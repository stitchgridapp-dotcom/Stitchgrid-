import { notFound } from "next/navigation";
import { getLegalPolicyBySlug, LEGAL_POLICIES_LIST } from "@/constants/legal";
import { LegalPolicyLayout } from "@/components/legal/LegalPolicyLayout";

export function generateStaticParams() {
  return LEGAL_POLICIES_LIST.map((policy) => ({ slug: policy.key }));
}

export default async function LegalPolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const policy = getLegalPolicyBySlug(slug);
  if (!policy) return notFound();
  return <LegalPolicyLayout policy={policy} />;
}
