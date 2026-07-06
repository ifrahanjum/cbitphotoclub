import { siteConfig } from "@/config/site";

export function PublicFooter() {
  return (
    <footer className="border-t border-border">
      <div className="container flex h-16 items-center justify-between text-sm text-muted-foreground">
        <span>
          © {new Date().getFullYear()} {siteConfig.name}
        </span>
        <span>
          with love,{" "}
          <a
            href="https://www.linkedin.com/in/ifrahanjum/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-sageGreen transition-colors underline decoration-dotted font-medium"
          >
            epifrahny
          </a>
        </span>
      </div>
    </footer>
  );
}
