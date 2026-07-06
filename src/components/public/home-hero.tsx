"use client";

import React from "react";
import { AnimatedHeaderSection } from "./AnimatedHeaderSection";

export function HomeHero() {
  const text = `Capturing the heartbeat of CBIT.
Dedicated to fostering creativity,
visual storytelling, and technical excellence.`;

  return (
    <section id="home" className="relative flex flex-col justify-end min-h-screen pb-12 overflow-hidden font-amiamie bg-white dark:bg-black transition-colors duration-500">
      <AnimatedHeaderSection
        subTitle="CBIT Photo Club"
        title="CBIT Photography Club"
        text={text}
        textColor="text-black dark:text-white"
        withScrollTrigger={false}
      />
    </section>
  );
}
