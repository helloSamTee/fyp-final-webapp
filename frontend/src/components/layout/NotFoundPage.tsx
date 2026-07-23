import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";

export function NotFoundPage() {
  const { t } = useI18n();

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex flex-col items-center gap-4">
        <span className="text-6xl font-bold text-muted-foreground">404</span>
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("notFound.title")}
        </h1>
        <p className="max-w-sm text-muted-foreground">
          {t("notFound.message")}
        </p>
        <Link
          to="/map"
          className={buttonVariants({ variant: "default", size: "lg", className: "mt-4" })}
        >
          <MapPin className="size-4" data-icon="inline-start" />
          {t("notFound.backToMap")}
        </Link>
      </div>
    </main>
  );
}
