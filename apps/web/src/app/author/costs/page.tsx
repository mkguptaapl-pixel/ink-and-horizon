import type { Metadata } from "next";
import { BookCostSimulator } from "@/components/book-cost-simulator";

export const metadata: Metadata = {
  title: "Book Cost Simulator",
  description: "Estimate book preparation costs, per-sale contribution and break-even volume.",
};

export default function BookCostsPage() {
  return <BookCostSimulator />;
}
