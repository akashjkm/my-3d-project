import { NextResponse } from 'next/server';
import { getDB, initDB } from '../../../lib/db';
import { cookies } from 'next/headers';
import fs from 'fs/promises';
import path from 'path';

export const config = {
    api: {
        bodyParser: false,
    },
};

export async function POST(req) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('adminToken')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        await initDB();
        
        const formData = await req.formData();
        const file = formData.get('file');
        const shape = formData.get('shape') || 'General';

        if (!file || typeof file === 'string') {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        // Validate type
        const ext = path.extname(file.name).toLowerCase();
        const allowedExts = ['.glb', '.gltf', '.obj', '.zip', '.png', '.mp4'];
        
        if (!allowedExts.includes(ext)) {
            return NextResponse.json({ error: `File type ${ext} not allowed.` }, { status: 400 });
        }

        const sizeMB = file.size / (1024 * 1024);
        if (sizeMB > 500) {
            return NextResponse.json({ error: 'File exceeds 500MB limit' }, { status: 400 });
        }

        // Save file
        const uploadDir = path.join(process.cwd(), 'public', 'uploads');
        await fs.mkdir(uploadDir, { recursive: true });

        const uniqueFileName = `${Date.now()}-${file.name.replace(/\s+/g, '-')}`;
        const filePath = path.join(uploadDir, uniqueFileName);

        const arrayBuffer = await file.arrayBuffer();
        await fs.writeFile(filePath, Buffer.from(arrayBuffer));

        // Format size
        let formattedSize = '';
        if (file.size < 1024 * 1024) {
            formattedSize = (file.size / 1024).toFixed(1) + ' KB';
        } else {
            formattedSize = sizeMB.toFixed(1) + ' MB';
        }

        // Determine type category
        let fileType = 'Asset';
        if (['.glb', '.gltf', '.obj'].includes(ext)) fileType = '3D Model';
        else if (ext === '.zip') fileType = 'Archive';
        else if (ext === '.mp4') fileType = 'Video';
        else if (ext === '.png') fileType = 'Image';

        const pool = getDB();
        const id = Date.now().toString();
        const uploadedAt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());

        await pool.execute(
            'INSERT INTO files (id, name, type, size, shape, uploadedAt) VALUES (?, ?, ?, ?, ?, ?)',
            [id, uniqueFileName, fileType, formattedSize, shape, uploadedAt]
        );

        return NextResponse.json({ success: true, file: { id, name: uniqueFileName, type: fileType, size: formattedSize, shape, uploadedAt } });
    } catch (error) {
        console.error('Upload Error:', error);
        return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }
}
