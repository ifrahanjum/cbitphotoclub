"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function PublicNav() {
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();
  
  const navRef = useRef<HTMLDivElement>(null);
  const linksRef = useRef<(HTMLDivElement | null)[]>([]);
  const contactRef = useRef<HTMLDivElement>(null);
  const topLineRef = useRef<HTMLSpanElement>(null);
  const bottomLineRef = useRef<HTMLSpanElement>(null);
  
  const tl = useRef<gsap.core.Timeline | null>(null);
  const iconTl = useRef<gsap.core.Timeline | null>(null);
  
  const [isOpen, setIsOpen] = useState(false);
  const [showBurger, setShowBurger] = useState(true);

  useGSAP(() => {
    // Initial states
    gsap.set(navRef.current, { xPercent: 100 });
    gsap.set(linksRef.current, {
      autoAlpha: 0,
      x: -20,
    });
    if (contactRef.current) {
      gsap.set(contactRef.current, {
        autoAlpha: 0,
        x: -20,
      });
    }

    // Timeline for menu slide out
    tl.current = gsap
      .timeline({ paused: true })
      .to(navRef.current, {
        xPercent: 0,
        duration: 0.8,
        ease: "power3.out",
      })
      .to(
        linksRef.current,
        {
          autoAlpha: 1,
          x: 0,
          stagger: 0.08,
          duration: 0.4,
          ease: "easeOut",
        },
        "<+0.2"
      )
      .to(
        contactRef.current,
        {
          autoAlpha: 1,
          x: 0,
          duration: 0.4,
          ease: "easeOut",
        },
        "<+0.1"
      );

    // Timeline for burger line rotation (X icon)
    iconTl.current = gsap
      .timeline({ paused: true })
      .to(topLineRef.current, {
        rotate: 45,
        y: 4,
        duration: 0.3,
        ease: "power2.inOut",
      })
      .to(
        bottomLineRef.current,
        {
          rotate: -45,
          y: -4,
          duration: 0.3,
          ease: "power2.inOut",
        },
        "<"
      );
  }, []);

  // Track scroll direction to hide/show burger menu button
  useEffect(() => {
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setShowBurger(currentScrollY <= lastScrollY || currentScrollY < 10);
      lastScrollY = currentScrollY;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleMenu = () => {
    if (!tl.current || !iconTl.current) return;
    if (isOpen) {
      tl.current.reverse();
      iconTl.current.reverse();
    } else {
      tl.current.play();
      iconTl.current.play();
    }
    setIsOpen(!isOpen);
  };

  const closeMenu = () => {
    if (!tl.current || !iconTl.current) return;
    if (isOpen) {
      tl.current.reverse();
      iconTl.current.reverse();
      setIsOpen(false);
    }
  };

  const navItems = [
    { label: "Home", href: "/" },
    { label: "Events", href: "/events" },
    { label: "Timeline", href: "/timeline" },
    { label: "Archive", href: "/archive" },
  ];

  const socials = [
    { name: "Instagram", href: "https://www.instagram.com/cbitphotoclub" },
  ];

  return (
    <>
      {/* Header bar hosting the Logo and Theme Switcher */}
      <header className="fixed top-0 left-0 right-0 z-40 h-20 flex items-center justify-between px-10 pointer-events-none">
        <Link
          href="/"
          onClick={closeMenu}
          className="pointer-events-auto font-amiamie-round font-black text-2xl tracking-widest text-black dark:text-white uppercase transition-colors"
        >
          {siteConfig.shortName}
        </Link>

        {/* Theme toggler */}
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="pointer-events-auto mr-24 rounded-full p-3 bg-black dark:bg-white text-white dark:text-black hover:scale-110 transition-all flex items-center justify-center shadow-lg"
          aria-label="Toggle Theme"
        >
          <Sun className="h-4 w-4 dark:hidden" />
          <Moon className="hidden h-4 w-4 dark:block" />
        </button>
      </header>

      {/* Fullscreen slide-out navigation menu */}
      <nav
        ref={navRef}
        className="fixed top-0 right-0 z-50 flex flex-col justify-between w-full h-screen px-10 uppercase bg-black text-white/80 py-20 md:py-28 gap-y-10 overflow-y-auto scrollbar-none md:w-1/2 md:left-1/2"
      >
        <div className="flex flex-col text-5xl gap-y-3 md:text-6xl lg:text-7xl font-amiamie font-light">
          {navItems.map((item, index) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <div
                key={index}
                ref={(el) => {
                  linksRef.current[index] = el;
                }}
              >
                <Link
                  href={item.href}
                  onClick={closeMenu}
                  className={cn(
                    "transition-all duration-300 hover:text-white hover:pl-4 block tracking-wider",
                    active ? "text-sageGreen font-normal" : "text-white/60"
                  )}
                >
                  {item.label}
                </Link>
              </div>
            );
          })}
        </div>

        {/* Contact info and Social links inside drawer */}
        <div
          ref={contactRef}
          className="flex flex-col flex-wrap justify-between gap-8 md:flex-row font-amiamie font-light"
        >
          <div>
            <p className="tracking-wider text-white/40 text-xs">E-mail</p>
            <p className="text-lg tracking-widest lowercase text-white">
              photography_wbc@cbit.ac.in
            </p>
          </div>
          <div>
            <p className="tracking-wider text-white/40 text-xs mb-1">Socials</p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {socials.map((social, index) => (
                <a
                  key={index}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs tracking-widest uppercase hover:text-white transition-colors"
                >
                  {"{ "}
                  {social.name}
                  {" }"}
                </a>
              ))}
            </div>
          </div>
        </div>
      </nav>

      {/* Floating Circular Burger Toggle Button */}
      <div
        className="fixed z-50 flex flex-col items-center justify-center gap-1.5 bg-black rounded-full cursor-pointer w-14 h-14 md:w-16 md:h-16 top-4 right-10 shadow-xl border border-white/10 hover:scale-105 transition-all select-none"
        onClick={toggleMenu}
        style={
          showBurger
            ? { clipPath: "circle(50% at 50% 50%)" }
            : { clipPath: "circle(0% at 50% 50%)" }
        }
      >
        <span
          ref={topLineRef}
          className="block w-6 h-0.5 bg-white rounded-full origin-center"
        ></span>
        <span
          ref={bottomLineRef}
          className="block w-6 h-0.5 bg-white rounded-full origin-center"
        ></span>
      </div>
    </>
  );
}
