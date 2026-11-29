import type { Metadata } from "next";
import { PassportClient } from "./PassportClient";

export const metadata: Metadata = {
  title: "דרכון הקפה שלי | Ca-Fe",
  description: "לתעד ביקורים ולגלות מקומות חדשים במדריך הקפה של Ca-Fe.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/passport" },
};

export default function PassportPage() {
  return <PassportClient />;
}
