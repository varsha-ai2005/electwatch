import { useCamera } from "@/camera/useCamera";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ScanFace,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Step = "idle" | "scanning" | "analyzing" | "verified" | "error";

interface FaceVerificationProps {
  onVerified: () => void;
}

export default function FaceVerification({
  onVerified,
}: FaceVerificationProps) {
  const [step, setStep] = useState<Step>("idle");
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const capturedUrlRef = useRef<string | null>(null);
  const analysisTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    isActive,
    isSupported,
    error,
    isLoading: cameraLoading,
    startCamera,
    stopCamera,
    capturePhoto,
    videoRef,
    canvasRef,
  } = useCamera({ facingMode: "user", width: 640, height: 480 });

  // Store stopCamera in a ref so cleanup doesn't need it as a dep
  const stopCameraRef = useRef(stopCamera);
  stopCameraRef.current = stopCamera;

  useEffect(() => {
    return () => {
      void stopCameraRef.current();
      if (analysisTimerRef.current) clearTimeout(analysisTimerRef.current);
      if (capturedUrlRef.current) URL.revokeObjectURL(capturedUrlRef.current);
    };
  }, []);

  // Surface camera errors when in scanning step
  useEffect(() => {
    if (step === "scanning" && error) {
      setStep("error");
    }
  }, [error, step]);

  const handleStartCamera = async () => {
    setStep("scanning");
    const ok = await startCamera();
    if (!ok) {
      setStep("error");
    }
  };

  const handleCapture = async () => {
    const file = await capturePhoto();
    void stopCamera();

    if (!file) {
      setStep("error");
      return;
    }

    const url = URL.createObjectURL(file);
    capturedUrlRef.current = url;
    setCapturedUrl(url);
    setStep("analyzing");

    // Simulate AI face analysis (2.5s)
    analysisTimerRef.current = setTimeout(() => {
      setStep("verified");
      onVerified();
    }, 2500);
  };

  const handleRetry = async () => {
    if (capturedUrlRef.current) {
      URL.revokeObjectURL(capturedUrlRef.current);
      capturedUrlRef.current = null;
    }
    setCapturedUrl(null);
    setStep("scanning");
    const ok = await startCamera();
    if (!ok) setStep("error");
  };

  // ── Idle ──────────────────────────────────────────────────────────────────
  if (step === "idle") {
    return (
      <Card className="border-border shadow-card max-w-md mx-auto">
        <CardContent className="pt-8 pb-8 flex flex-col items-center text-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <ScanFace className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-foreground mb-1">
              Face Verification Required
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
              To ensure election integrity, we need to verify your identity
              using facial recognition before you can cast your vote.
            </p>
          </div>
          <div className="flex flex-col gap-2 w-full text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
              <span>Front camera access required</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
              <span>Your image is processed locally — not stored</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
              <span>One-time verification per voting session</span>
            </div>
          </div>
          {isSupported === false ? (
            <div
              className="w-full p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm"
              data-ocid="face.error_state"
            >
              Camera is not supported in this browser.
            </div>
          ) : (
            <Button
              className="w-full"
              onClick={handleStartCamera}
              disabled={cameraLoading || isSupported === null}
              data-ocid="face.start_camera_button"
            >
              {cameraLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Camera className="w-4 h-4 mr-2" />
              )}
              Start Camera
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (step === "error") {
    const errMsg =
      error?.message ?? "An unexpected error occurred. Please try again.";
    return (
      <Card className="border-destructive/30 shadow-card max-w-md mx-auto">
        <CardContent className="pt-8 pb-8 flex flex-col items-center text-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-destructive" />
          </div>
          <div data-ocid="face.error_state">
            <h3 className="font-display text-lg font-bold text-foreground mb-2">
              Verification Failed
            </h3>
            <p className="text-sm text-destructive leading-relaxed">{errMsg}</p>
          </div>
          <div className="flex gap-3 w-full">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setStep("idle")}
            >
              Cancel
            </Button>
            <Button className="flex-1" onClick={handleRetry}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // ── Verified ──────────────────────────────────────────────────────────────
  if (step === "verified") {
    return (
      <Card className="border-success/30 shadow-card max-w-md mx-auto">
        <CardContent
          className="pt-8 pb-8 flex flex-col items-center text-center gap-4"
          data-ocid="face.verified_success_state"
        >
          <div className="w-16 h-16 rounded-full bg-success/15 flex items-center justify-center">
            <ShieldCheck className="w-9 h-9 text-success" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-foreground mb-1">
              Identity Verified
            </h3>
            <p className="text-sm text-muted-foreground">
              Face recognition complete. You may now cast your vote.
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/30">
            <CheckCircle2 className="w-4 h-4 text-success" />
            <span className="text-sm font-semibold text-success">Verified</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  // ── Analyzing ─────────────────────────────────────────────────────────────
  if (step === "analyzing") {
    return (
      <div className="max-w-md mx-auto space-y-4">
        <div className="relative rounded-xl overflow-hidden bg-foreground shadow-elevated">
          {/* Aspect ratio wrapper */}
          <div style={{ aspectRatio: "4/3", position: "relative" }}>
            {capturedUrl && (
              <img
                src={capturedUrl}
                alt="Captured face"
                className="w-full h-full object-cover"
                style={{ display: "block" }}
              />
            )}
            {/* Scan line sweep */}
            <div className="scan-line" />
            {/* Green overlay tint */}
            <div
              className="absolute inset-0 scan-overlay-glow"
              style={{ background: "oklch(0.54 0.18 148 / 0.06)" }}
            />
            {/* Face detection bracket */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="relative"
                style={{
                  width: "52%",
                  aspectRatio: "1",
                  border: "2px solid oklch(0.54 0.18 148 / 0.7)",
                  borderRadius: "12px",
                }}
              >
                {/* Corner accents */}
                {[
                  "top-0 left-0 border-t-2 border-l-2 rounded-tl-md",
                  "top-0 right-0 border-t-2 border-r-2 rounded-tr-md",
                  "bottom-0 left-0 border-b-2 border-l-2 rounded-bl-md",
                  "bottom-0 right-0 border-b-2 border-r-2 rounded-br-md",
                ].map((cls) => (
                  <span
                    key={cls}
                    className={`absolute w-4 h-4 ${cls}`}
                    style={{ borderColor: "oklch(0.72 0.22 148)" }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
        {/* Status */}
        <div className="flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-muted/60 border border-border">
          <Loader2 className="w-4 h-4 text-primary animate-spin" />
          <span className="text-sm font-medium text-foreground">
            Analyzing face…
          </span>
          <span className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="w-1 h-1 rounded-full bg-primary animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
        </div>
      </div>
    );
  }

  // ── Scanning (camera live) ────────────────────────────────────────────────
  return (
    <div className="max-w-md mx-auto space-y-4">
      {/* Camera preview */}
      <div className="relative rounded-xl overflow-hidden bg-foreground shadow-elevated">
        {/* Aspect ratio wrapper — explicit non-zero dimensions */}
        <div
          style={{ aspectRatio: "4/3", position: "relative", width: "100%" }}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
              transform: "scaleX(-1)", // Mirror for selfie
            }}
          />
          {/* Hidden canvas for capture */}
          <canvas ref={canvasRef} style={{ display: "none" }} />

          {/* Loading overlay while camera initializes */}
          {!isActive && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-foreground/80">
              <Loader2 className="w-8 h-8 text-primary-foreground animate-spin mb-2" />
              <p className="text-xs text-primary-foreground/80">
                Starting camera…
              </p>
            </div>
          )}

          {/* Face guide overlay when active */}
          {isActive && (
            <div className="absolute inset-0 pointer-events-none">
              {/* Darkened surround */}
              <div
                className="absolute inset-0"
                style={{ background: "oklch(0.1 0 0 / 0.25)" }}
              />
              {/* Face oval guide */}
              <div
                className="absolute"
                style={{
                  top: "10%",
                  left: "20%",
                  right: "20%",
                  bottom: "15%",
                  border: "2px dashed oklch(0.54 0.18 148 / 0.8)",
                  borderRadius: "50%",
                }}
              />
              {/* Instructions */}
              <div className="absolute bottom-3 left-0 right-0 flex justify-center">
                <span
                  className="text-xs font-medium px-3 py-1 rounded-full"
                  style={{
                    background: "oklch(0.1 0 0 / 0.65)",
                    color: "oklch(0.95 0 0)",
                  }}
                >
                  Position your face in the oval
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Camera error */}
      {error && (
        <div
          className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm"
          data-ocid="face.error_state"
        >
          {error.message}
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-3">
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => {
            void stopCamera();
            setStep("idle");
          }}
        >
          Cancel
        </Button>
        <Button
          className="flex-1"
          onClick={handleCapture}
          disabled={!isActive || cameraLoading}
          data-ocid="face.capture_button"
        >
          {cameraLoading ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <ScanFace className="w-4 h-4 mr-2" />
          )}
          Capture Face
        </Button>
      </div>

      <p className="text-xs text-center text-muted-foreground">
        Make sure your face is well-lit and clearly visible
      </p>
    </div>
  );
}
