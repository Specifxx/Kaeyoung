import type { Metadata } from "next";
import { PageHead } from "@/components/Section";
import { Browse } from "@/components/Browse";

export const metadata: Metadata = {
  title: "Search skincare and beauty",
  robots: { index: false, follow: true },
  alternates: { canonical: "/search" },
};

export default function Search() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-40">
      <PageHead title="Search skincare and beauty" sub="Type a brand, a product, an ingredient or a barcode." />
      <Browse search />
    </div>
  );
}
