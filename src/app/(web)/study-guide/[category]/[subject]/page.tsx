import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STUDY_GUIDE_CATEGORIES, getSubjectBySlugs } from "@/lib/study-guide-data";
import { buildNoIndexMetadata, buildPublicMetadata } from "@/lib/seo/metadata";
import {
  buildArticleSchema,
  buildBreadcrumbListSchema,
  buildLearningResourceSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";
import { SubjectPageClient } from "./page-client";

type Props = {
  params: Promise<{ category: string; subject: string }>;
};

export async function generateStaticParams() {
  const params: { category: string; subject: string }[] = [];
  for (const cat of STUDY_GUIDE_CATEGORIES) {
    for (const subj of cat.subjects) {
      params.push({
        category: cat.slug,
        subject: subj.slug,
      });
    }
  }
  return params;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: catSlug, subject: subjSlug } = await params;
  const result = getSubjectBySlugs(catSlug, subjSlug);
  if (!result) {
    return buildNoIndexMetadata({
      title: "Study Guide Topic Not Found",
      description: "The requested nursing study guide topic could not be found.",
    });
  }
  return buildPublicMetadata({
    title: result.subject.title,
    description: result.subject.summary,
    canonicalPath: `/study-guide/${result.category.slug}/${result.subject.slug}`,
    ogType: "article",
    imagePath: "/images/illustrations/prepford-study-guide-overview.png",
    imageAlt: `${result.subject.title} — ${result.category.title}`,
  });
}

export default async function StudyGuideSubjectPage({ params }: Props) {
  const { category: catSlug, subject: subjSlug } = await params;
  const result = getSubjectBySlugs(catSlug, subjSlug);

  if (!result) {
    notFound();
  }

  const categoryPath = `/study-guide/${result.category.slug}`;
  const subjectPath = `${categoryPath}/${result.subject.slug}`;
  const jsonLd = [
    buildArticleSchema({
      headline: result.subject.title,
      description: result.subject.summary,
      path: subjectPath,
      articleSection: result.category.title,
    }),
    buildLearningResourceSchema({
      name: result.subject.title,
      description: result.subject.summary,
      path: subjectPath,
      learningResourceType: "Clinical Study Note",
      educationalLevel: result.subject.difficulty,
      about: [result.category.title, result.subject.title],
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "Study Guide", path: "/study-guide" },
      { name: result.category.title, path: categoryPath },
      { name: result.subject.title, path: subjectPath },
    ]),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SubjectPageClient category={result.category} subject={result.subject} />
    </>
  );
}
