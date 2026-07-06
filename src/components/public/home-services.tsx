"use client";

import React, { useRef } from "react";
import { AnimatedHeaderSection } from "./AnimatedHeaderSection";
import { useMediaQuery } from "react-responsive";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const servicesData = [
  {
    title: "Official Media Coverage",
    description: "We provide comprehensive, high-quality photography and videography coverage for CBIT's flagship events, cultural festivals, technical fests, sports meets, workshops, and seminars, documenting campus life for lasting memories.",
    items: [
      { title: "Event Documentation", description: "Meticulous documentation of student initiatives and fests." },
      { title: "Collaborative Projects", description: "Partnerships with student clubs and campus organizations." },
      { title: "Archival Quality", description: "Preserving every milestone and historic moment of the institute." },
    ],
  },
  {
    title: "Workshops & Mentorship",
    description: "We host specialized learning forums to help students explore photography beyond basic snapshots, developing their technical proficiency, artistic vision, and portfolio building skills.",
    items: [
      { title: "Camera Tech & Basics", description: "Hands-on guidance for exposure, lighting, and framing." },
      { title: "Creative Composition", description: "Mentorship sessions to nurture individual artistic expression." },
      { title: "Portfolio Building", description: "Structuring a professional body of visual work." },
    ],
  },
  {
    title: "Creative Challenges",
    description: "Our members regularly engage in outdoor photography walks, competitive photo hunts, and active creative prompt challenges designed to push creative boundaries.",
    items: [
      { title: "Photography Walks", description: "Exploring diverse genres like street, wildlife, and architecture." },
      { title: "Photo Hunts", description: "Competitive prompts to capture specific themes on campus." },
      { title: "Exhibitions & Contests", description: "Opportunities to display work and win club recognition." },
    ],
  },
  {
    title: "Post-Processing Sessions",
    description: "We conduct hands-on training for editing, color grading, and asset management, ensuring visual stories are processed to professional standards.",
    items: [
      { title: "Editing Sessions", description: "Mastering industry-standard post-processing workflows." },
      { title: "Visual Consistency", description: "Refining aesthetics for social media and official archives." },
      { title: "Community Feedback", description: "Collaborative review to improve editing and storytelling skills." },
    ],
  },
];

export function HomeServices() {
  const serviceRefs = useRef<(HTMLDivElement | null)[]>([]);
  const isDesktop = useMediaQuery({ minWidth: "48rem" }); // 768px
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  useGSAP(() => {
    serviceRefs.current.forEach((el) => {
      if (!el) return;

      gsap.from(el, {
        y: 200,
        scrollTrigger: {
          trigger: el,
          start: "top 80%",
        },
        duration: 1,
        ease: "circ.out",
      });
    });
  }, []);

  const text = `Empowering visual storytellers,
capturing the spirit of Chaitanya Bharathi
Institute of Technology through every lens.`;

  return (
    <section id="services" className="min-h-screen bg-black rounded-t-[2.5rem] font-amiamie text-white pb-16">
      <AnimatedHeaderSection
        subTitle="What We Do"
        title="Our Core Activities"
        text={text}
        textColor="text-white"
        withScrollTrigger={true}
      />
      
      <div className="flex flex-col gap-8 mt-12">
        {servicesData.map((service, index) => (
          <div
            ref={(el) => {
              serviceRefs.current[index] = el;
            }}
            key={index}
            className="sticky px-10 pt-6 pb-12 text-white bg-black border-t-2 border-white/20"
            style={
              mounted && isDesktop
                ? {
                    top: `calc(10vh + ${index * 5}rem)`,
                    marginBottom: `${(servicesData.length - index - 1) * 3}rem`,
                  }
                : { top: 0 }
            }
          >
            <div className="flex items-center justify-between gap-4 font-light">
              <div className="flex flex-col gap-6 w-full">
                <h2 className="text-4xl lg:text-5xl font-amiamie-round font-black text-sageGreen">{service.title}</h2>
                <p className="text-xl leading-relaxed tracking-widest lg:text-2xl text-white/60 text-pretty">
                  {service.description}
                </p>
                <div className="flex flex-col gap-4 text-2xl sm:gap-6 lg:text-3xl text-white/80 mt-6">
                  {service.items.map((item, itemIndex) => (
                    <div key={`item-${index}-${itemIndex}`}>
                      <div className="flex flex-col md:flex-row md:items-baseline">
                        <h3 className="flex font-normal">
                          <span className="mr-8 text-lg text-white/30">
                            0{itemIndex + 1}
                          </span>
                          {item.title}
                        </h3>
                        <span className="md:ml-6 text-sm text-white/50 lowercase tracking-widest">
                          {item.description}
                        </span>
                      </div>
                      {itemIndex < service.items.length - 1 && (
                        <div className="w-full h-px my-4 bg-white/10" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
