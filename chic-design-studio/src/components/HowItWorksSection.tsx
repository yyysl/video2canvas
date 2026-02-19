import { ArrowRight } from "lucide-react";

const steps = [
  {
    number: "01",
    title: "粘贴链接",
    description: "复制 YouTube 或 Bilibili 视频链接，粘贴到输入框中",
  },
  {
    number: "02",
    title: "AI 解析",
    description: "AI 自动提取字幕、分析内容结构、识别关键知识点",
  },
  {
    number: "03",
    title: "生成导图",
    description: "几秒钟内生成可交互的思维导图，支持编辑和导出",
  },
];

const HowItWorksSection = () => {
  return (
    <section className="py-32">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
            简单三步
            <br />
            开启高效学习
          </h2>
          <p className="text-xl text-muted-foreground">
            无需复杂设置，从链接到思维导图只需几秒钟
          </p>
        </div>

        {/* Steps */}
        <div className="relative">
          {/* Connection line */}
          <div className="hidden lg:block absolute top-1/2 left-[calc(16.67%-30px)] right-[calc(16.67%-30px)] h-px bg-border -translate-y-1/2" />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
            {steps.map((step, index) => (
              <div key={step.number} className="relative">
                {/* Mobile arrow */}
                {index < steps.length - 1 && (
                  <div className="lg:hidden flex justify-center my-4">
                    <ArrowRight className="w-6 h-6 text-muted-foreground rotate-90" />
                  </div>
                )}

                <div className="relative text-center p-8 bg-card rounded-2xl border border-border/50">
                  {/* Step number */}
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary text-primary-foreground text-2xl font-bold mb-6">
                    {step.number}
                  </div>

                  {/* Content */}
                  <h3 className="text-2xl font-semibold mb-4">{step.title}</h3>
                  <p className="text-muted-foreground text-lg leading-relaxed">
                    {step.description}
                  </p>
                </div>

                {/* Desktop arrow */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:flex absolute top-1/2 -right-6 -translate-y-1/2 z-10">
                    <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                      <ArrowRight className="w-5 h-5 text-muted-foreground" />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
