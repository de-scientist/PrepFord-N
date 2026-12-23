"use client";

import { HeroSection } from "@/components/home/hero-section";
import { ExamPathwayCards } from "@/components/home/exam-pathway-cards";
import { QuestionLearningShowcase } from "@/components/home/question-learning-showcase";
import { StudyGuidePreview } from "@/components/home/study-guide-preview";
import { TestimonialsPreview } from "@/components/home/testimonials-preview";
import { GeoAeoFaqSection } from "@/components/home/geo-aeo-faq";
import { FinalCTA } from "@/components/home/final-cta";
import { FloatingSupportWidget } from "@/components/support/FloatingSupportWidget";

export default function HomePageContent() {
  return (
    <>
      <HeroSection />
      <ExamPathwayCards />
      <QuestionLearningShowcase />
      <StudyGuidePreview />
      <TestimonialsPreview />
      <GeoAeoFaqSection />
      <FinalCTA />
      <FloatingSupportWidget pathway="NCLEX_RN" />
    </>
  );
}
