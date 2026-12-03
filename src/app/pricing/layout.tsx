import type { Metadata } from "next";

export const metadata: Metadata = {
  // Was "Gnostiri Premium — Plans" while the page body, the checkout route
  // and the providers all call the product "Prime". The tab and the product
  // disagreed about the product's own name.
  title: "Gnostiri Prime — Plans",
  description:
    "High-school exam banks and university courses, the AI Tutor, adaptive study plans and completion certificates.",
};

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
