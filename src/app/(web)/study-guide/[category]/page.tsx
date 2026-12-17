import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STUDY_GUIDE_CATEGORIES, getCategoryBySlug } from "@/lib/study-guide-data";
import { buildNoIndexMetadata, buildPublicMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListSchema,
  buildLearningResourceSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";
import { CategoryPageClient } from "./page-client";

type Props = {
  params: Promise<{ category: string }>;
};

export async function generateStaticParams() {
  return STUDY_GUIDE_CATEGORIES.map((cat) => ({
    category: cat.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) {
    return buildNoIndexMetadata({
      title: "Study Guide Category Not Found",
      description: "The requested nursing study guide category could not be found.",
    });
  }
  return buildPublicMetadata({
    title: `${category.title} Study Notes`,
    description: category.description,
    canonicalPath: `/study-guide/${category.slug}`,
    imagePath: "/images/illustrations/prepford-study-guide-overview.png",
    imageAlt: `${category.title} — PrepFord NCLEX Study Notes`,
  });
}

export default async function StudyGuideCategoryPage({ params }: Props) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const categoryPath = `/study-guide/${category.slug}`;
  const jsonLd = [
    buildLearningResourceSchema({
      name: `${category.title} Study Notes`,
      description: category.description,
      path: categoryPath,
      learningResourceType: "Study Guide Category",
      educationalLevel: "NCLEX-RN and NCLEX-PN Candidates",
      about: category.subjects.map((s) => s.title),
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "Study Guide", path: "/study-guide" },
      { name: category.title, path: categoryPath },
    ]),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <CategoryPageClient category={category} />
    </>
  );
}
