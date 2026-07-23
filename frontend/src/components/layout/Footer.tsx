import { ExternalLink } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";

export function Footer() {
  const { t } = useI18n();

  const officialSources = [
    {
      label: t("footer.prabn"),
      href: "https://publicinfobanjir.water.gov.my/mengenai-kami/prabn/?lang=en",
    },
    {
      label: t("footer.googleFloodHub"),
      href: "https://sites.research.google/floods/l/0/0/3",
    },
    {
      label: t("footer.openMeteo"),
      href: "https://open-meteo.com/",
    },
  ];

  return (
    <footer className="bg-slate-50 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-5">
          {/* Official Data Sources */}
          <div className="text-center">
            <p className="text-xs font-semibold text-slate-700 mb-2">
              {t("footer.officialSources")}
            </p>
            <nav className="flex flex-col sm:flex-row items-center sm:gap-6">
              {officialSources.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm text-blue-600 hover:text-blue-800 underline-offset-4 hover:underline transition-colors"
                >
                  {link.label}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ))}
            </nav>
          </div>

          {/* Disclaimer */}
          <p className="text-xs text-slate-500 text-center max-w-2xl">
            {t("footer.disclaimer")}
          </p>

          {/* Copyright */}
          <p className="text-xs text-slate-400 text-center">
            {t("footer.copyright")}
          </p>
        </div>
      </div>
    </footer>
  );
}
