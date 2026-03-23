import { NextResponse } from "next/server";
import { getDB } from "../../../lib/db";
import fs from "fs/promises";
import path from "path";

export async function GET() {
  try {
    const db = getDB();

    const [rows] = await db.execute("SELECT * FROM files");

    return NextResponse.json(rows);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to fetch files" },
      { status: 500 }
    );
  }
}

export async function DELETE(req) {
  try {
    const db = getDB();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "File id is required" },
        { status: 400 }
      );
    }

    const [rows] = await db.execute(
      "SELECT * FROM files WHERE id = ? LIMIT 1",
      [id]
    );

    if (!rows.length) {
      return NextResponse.json(
        { error: "File not found" },
        { status: 404 }
      );
    }

    const file = rows[0];
    const uploadsDir = path.join(process.cwd(), "public", "uploads");

    const tryDeleteFile = async (fileName) => {
      if (!fileName) return;

      try {
        const filePath = path.join(uploadsDir, fileName);
        await fs.unlink(filePath);
      } catch (err) {
        console.warn(`Could not delete file: ${fileName}`, err.message);
      }
    };

    // main uploaded file
    await tryDeleteFile(file.name);

    // thumbnail if exists
    await tryDeleteFile(file.thumbnail);

    // feature image if exists
    await tryDeleteFile(file.feature_image);
    await tryDeleteFile(file.featureImage);

    await db.execute("DELETE FROM files WHERE id = ?", [id]);

    return NextResponse.json({
      success: true,
      message: "File deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to delete file" },
      { status: 500 }
    );
  }
}