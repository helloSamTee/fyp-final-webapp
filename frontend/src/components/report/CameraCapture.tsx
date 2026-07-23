import { useRef, useCallback } from "react";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/hooks/useI18n";
import { validateCapturedPhoto } from "@/lib/validators";

interface CameraCaptureProps {
  value: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  maxSizeMB: number;
}

export function CameraCapture({
  value,
  onChange,
  error,
  maxSizeMB,
}: CameraCaptureProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleCapture = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) {
        onChange(null);
        return;
      }

      const result = validateCapturedPhoto(file);
      if (!result.valid) {
        onChange(null);
        // Reset input so the same file can be re-selected
        if (inputRef.current) {
          inputRef.current.value = "";
        }
        return;
      }

      onChange(file);
    },
    [onChange]
  );

  const handleButtonClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const validationError = error;
  const preview = value ? URL.createObjectURL(value) : null;

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium leading-none">
        {t("report.capturePhoto")}
      </label>
      <p className="text-sm text-muted-foreground">
        {t("report.capturePhotoDesc")}
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg"
        capture="environment"
        onChange={handleCapture}
        className="hidden"
        aria-label={t("report.capturePhoto")}
      />

      {preview ? (
        <div className="relative">
          <img
            src={preview}
            alt={t("report.capturePhoto")}
            className="w-full max-h-48 object-cover rounded-md border"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-2"
            onClick={handleButtonClick}
          >
            <Camera className="h-4 w-4 mr-2" />
            {t("report.capturePhoto")}
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="w-full h-32 border-dashed flex flex-col items-center justify-center gap-2"
          onClick={handleButtonClick}
        >
          <Camera className="h-8 w-8 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {t("report.capturePhoto")}
          </span>
        </Button>
      )}

      {validationError && (
        <p className="text-sm text-destructive" role="alert">
          {validationError}
        </p>
      )}

      <p className="text-xs text-muted-foreground">
        JPEG only, max {maxSizeMB}MB
      </p>
    </div>
  );
}
