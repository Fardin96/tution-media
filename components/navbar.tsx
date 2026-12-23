"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowLinkButton } from "@/components/arrow-link-button";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetClose,
} from "@/components/ui/sheet";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu02Icon } from "@hugeicons/core-free-icons";
import type { NavBlock } from "@/lib/site-content";

type NavbarProps = {
  links: NavBlock["links"];
  cta: NavBlock["cta"];
};

// Next skips scrolling when the URL hash is unchanged, so a second click on
// "/#categories" would do nothing. Scroll by hand when already on that page.
function scrollToHash(e: React.MouseEvent, href: string, pathname: string) {
  const [path, hash] = href.split("#");
  if (!hash || path !== pathname) return;
  const target = document.getElementById(hash);
  if (!target) return;
  e.preventDefault();
  history.replaceState(null, "", href);
  target.scrollIntoView();
}

export function Navbar({ links, cta }: NavbarProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="relative top-[var(--navbar-top-offset)] z-50 -mb-[var(--navbar-height)] flex w-full items-center bg-transparent">
      <nav className="mx-auto flex h-[var(--navbar-height)] w-full max-w-[1280px] items-center gap-6 px-4 sm:px-6 lg:justify-between lg:px-8">
        <Link
          href="/"
          data-home-link
          className="mx-auto flex max-w-full shrink-0 items-center gap-2 lg:mx-0"
        >
          {/* Declared at the file's real 732x212: a wrong ratio sized the logo before it loaded and pushed the header. */}
          <Image
            src="/assets/brand/masters-hub-logo.png"
            alt="Masters Hub"
            className="aspect-[732/212] h-11 w-auto sm:h-14"
            width={732}
            height={212}
            preload
          />
        </Link>

        <div className="hidden min-w-0 items-center gap-6 lg:flex xl:gap-8">
          {links.map((link, i) => (
            <Link
              key={i}
              href={link.href}
              onClick={(e) => scrollToHash(e, link.href, pathname)}
              className="font-regular text-lg whitespace-nowrap text-[color-mix(in_oklab,var(--color-neutral-gray),var(--color-neutral-charcoal))] transition-colors hover:text-[var(--color-neutral-charcoal)]"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="hidden shrink-0 lg:block">
          <ArrowLinkButton href={cta.href}>{cta.label}</ArrowLinkButton>
        </div>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild className="lg:hidden">
            <button
              type="button"
              className="absolute right-4 inline-flex items-center justify-center rounded-lg p-2.5 text-[var(--color-neutral-charcoal)] transition-colors hover:bg-black/5 sm:right-6"
              aria-label="Open menu"
            >
              <HugeiconsIcon
                icon={Menu02Icon}
                className="size-6"
                strokeWidth={2}
              />
            </button>
          </SheetTrigger>
          <SheetContent
            side="right"
            className="h-dvh! w-screen! max-w-none! border-l-0! bg-white"
          >
            <div className="flex h-full flex-col pt-12">
              <div className="flex flex-col gap-6 px-6">
                {links.map((link, i) => (
                  <Link
                    key={i}
                    href={link.href}
                    onClick={(e) => {
                      setMenuOpen(false);
                      scrollToHash(e, link.href, pathname);
                    }}
                    className="text-lg font-medium text-[var(--color-neutral-charcoal)] transition-colors hover:text-[var(--color-primary-hover)]"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              <div className="mt-auto flex w-full justify-center bg-[var(--color-primary-core)] px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                <SheetClose asChild>
                  <ArrowLinkButton href={cta.href}>{cta.label}</ArrowLinkButton>
                </SheetClose>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </header>
  );
}
