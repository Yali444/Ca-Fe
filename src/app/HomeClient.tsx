"use client";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import IsraelCoffeeGuide from "@/components/IsraelCoffeeGuide";

export default function HomeClient() {
  return (
    <ErrorBoundary>
      <IsraelCoffeeGuide />
    </ErrorBoundary>
  );
}
