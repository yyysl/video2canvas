import { useState, useEffect } from "react";
import { Check, Loader2 } from "lucide-react";

interface ParsingProgressProps {
  onComplete: () => void;
}

const steps = [
  { id: 1, label: "视频已捕获", duration: 1000 },
  { id: 2, label: "字幕提取完成", duration: 1500 },
  { id: 3, label: "AI 结构化分析中", duration: 2000 },
  { id: 4, label: "脑图生成完成", duration: 1000 },
];

const ParsingProgress = ({ onComplete }: ParsingProgressProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  useEffect(() => {
    if (currentStep < steps.length) {
      const timer = setTimeout(() => {
        setCompletedSteps((prev) => [...prev, steps[currentStep].id]);
        setCurrentStep((prev) => prev + 1);
      }, steps[currentStep].duration);

      return () => clearTimeout(timer);
    } else {
      // All steps complete
      const completeTimer = setTimeout(onComplete, 500);
      return () => clearTimeout(completeTimer);
    }
  }, [currentStep, onComplete]);

  return (
    <div className="space-y-4">
      {steps.map((step, index) => {
        const isCompleted = completedSteps.includes(step.id);
        const isActive = currentStep === index && !isCompleted;

        return (
          <div
            key={step.id}
            className={`flex items-center gap-3 transition-all duration-300 ${
              isCompleted ? "opacity-100" : isActive ? "opacity-100" : "opacity-40"
            }`}
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${
                isCompleted
                  ? "bg-green-500"
                  : isActive
                  ? "bg-accent"
                  : "bg-secondary"
              }`}
            >
              {isCompleted ? (
                <Check className="w-4 h-4 text-primary-foreground" />
              ) : isActive ? (
                <Loader2 className="w-4 h-4 text-accent-foreground animate-spin" />
              ) : (
                <span className="text-xs text-muted-foreground">{step.id}</span>
              )}
            </div>
            <span
              className={`text-sm font-medium ${
                isCompleted ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default ParsingProgress;
