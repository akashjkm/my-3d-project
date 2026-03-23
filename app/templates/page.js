"use client";

import { useRouter } from "next/navigation";
import styles from "./page.module.css";

const templates = [
  {
    key: "box",
    title: "Standard Box",
    description: "A classic rectangular box ideal for a wide range of products.",
    icon: (
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path
          d="M8 18L32 6L56 18V50L32 62L8 50V18Z"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M8 18L32 30L56 18" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "square_box",
    title: "Square Box",
    description: "A compact square box that works well for gift sets and premium packaging.",
    icon: (
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="10" y="14" width="44" height="36" rx="4" stroke="currentColor" strokeWidth="4" />
        <path d="M10 14L32 6L54 14" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "rectangle_box",
    title: "Rectangle Box",
    description: "A wide box layout for products that need extra shelf appeal.",
    icon: (
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="8" y="16" width="48" height="32" rx="5" stroke="currentColor" strokeWidth="4" />
        <path d="M8 16L32 8L56 16" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "bottle",
    title: "Bottle",
    description: "A sleek bottle shape suited for beverages, cosmetics, and more.",
    icon: (
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path
          d="M32 8c-6 0-8 4-8 4v8c0 4 4 8 8 8s8-4 8-8V12s-2-4-8-4Z"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M24 24h16l6 32H18l6-32Z"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    key: "pouch",
    title: "Pouch",
    description: "A flexible pouch design perfect for powders, snacks, and liquids.",
    icon: (
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path
          d="M16 14h32l6 36c0 4-3 6-6 6H16c-3 0-6-2-6-6l6-36Z"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M22 14v-4h20v4" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "can",
    title: "Can",
    description: "A cylindrical can design for drinks and canned goods.",
    icon: (
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="18" y="12" width="28" height="40" rx="12" stroke="currentColor" strokeWidth="4" />
        <ellipse cx="32" cy="16" rx="14" ry="6" stroke="currentColor" strokeWidth="4" />
        <path d="M18 16C18 20 26 22 32 22C38 22 46 20 46 16" stroke="currentColor" strokeWidth="4" />
      </svg>
    ),
  },
];

function TemplateCard({ template }) {
  const router = useRouter();

  const goToDesigner = () => {
    router.push(`/designer?shape=${template.key}`);
  };

  return (
    <button type="button" className={styles.card} onClick={goToDesigner} aria-label={`Choose ${template.title}`}>
      <div className={styles.icon} aria-hidden="true">
        {template.icon}
      </div>
      <div className={styles.body}>
        <h3 className={styles.title}>{template.title}</h3>
        <p className={styles.description}>{template.description}</p>
      </div>
      <span className={styles.arrow} aria-hidden="true">
        →
      </span>
    </button>
  );
}

export default function TemplateSelectionPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.heading}>Choose a packaging template</h1>
        <p className={styles.subhead}>Start your 3D design with a template that matches your product style.</p>
      </header>

      <section className={styles.grid}>
        {templates.map((template) => (
          <TemplateCard key={template.key} template={template} />
        ))}
      </section>
    </main>
  );
}
