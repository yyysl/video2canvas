import { BookOpen, Briefcase, Video } from "lucide-react";

const useCases = [
  {
    icon: BookOpen,
    role: "终身学习者",
    scenario: "网课、技术讲座、TED",
    painPoint: "内容太长记不住，找重点需来回拖动进度条",
    solution: "AI 自动提取知识结构，一眼看懂视频脉络，复习效率翻倍",
    gradient: "from-blue-500/10 to-purple-500/10",
  },
  {
    icon: Video,
    role: "内容创作者",
    scenario: "拆解爆款视频、搜集素材",
    painPoint: "逐句记录效率低，难以直观看到视频的结构大纲",
    solution: "快速分析视频结构，发现爆款内容的逻辑套路",
    gradient: "from-orange-500/10 to-red-500/10",
  },
  {
    icon: Briefcase,
    role: "职场专业人士",
    scenario: "行业分析、产品发布会",
    painPoint: "没时间看完，需要快速获取结论并分享给同事",
    solution: "5 分钟掌握 2 小时视频精华，一键导出分享",
    gradient: "from-green-500/10 to-teal-500/10",
  },
];

const UseCasesSection = () => {
  return (
    <section id="product" className="py-32 bg-secondary/30">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
            为你量身打造
          </h2>
          <p className="text-xl text-muted-foreground">
            无论你是学生、创作者还是职场人士，Video2Canvas 都能帮你节省时间
          </p>
        </div>

        {/* Use cases */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {useCases.map((useCase) => (
            <div
              key={useCase.role}
              className="group relative p-8 bg-card rounded-2xl border border-border/50 overflow-hidden hover:shadow-card transition-all duration-300"
            >
              {/* Background gradient */}
              <div className={`absolute inset-0 bg-gradient-to-br ${useCase.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />

              <div className="relative">
                {/* Icon */}
                <div className="w-14 h-14 rounded-xl bg-secondary flex items-center justify-center mb-6">
                  <useCase.icon className="w-7 h-7" />
                </div>

                {/* Role & Scenario */}
                <div className="mb-6">
                  <h3 className="text-2xl font-semibold mb-2">{useCase.role}</h3>
                  <p className="text-sm text-muted-foreground">场景：{useCase.scenario}</p>
                </div>

                {/* Pain point */}
                <div className="mb-4 p-4 rounded-xl bg-secondary/50">
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">痛点：</span>
                    {useCase.painPoint}
                  </p>
                </div>

                {/* Solution */}
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">解决方案：</span>
                  {useCase.solution}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default UseCasesSection;
