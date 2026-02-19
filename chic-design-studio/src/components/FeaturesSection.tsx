import { Brain, Clock, Download, Link2, Paintbrush, Zap } from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "一键转化",
    description: "粘贴链接即可，AI 自动提取视频字幕并生成结构化思维导图，无需手动操作",
  },
  {
    icon: Brain,
    title: "智能分析",
    description: "基于先进的 AI 模型，准确识别视频的主题、章节和关键知识点",
  },
  {
    icon: Link2,
    title: "时间轴关联",
    description: "每个节点都与视频时间轴精准绑定，点击即可跳转到对应视频片段",
  },
  {
    icon: Paintbrush,
    title: "自由编辑",
    description: "支持拖拽、编辑、添加笔记，打造属于自己的知识图谱",
  },
  {
    icon: Download,
    title: "多格式导出",
    description: "支持导出为 PNG、PDF、Markdown，轻松分享或整合到其他工具",
  },
  {
    icon: Clock,
    title: "效率提升",
    description: "将 2 小时视频浓缩为 5 分钟思维导图，学习效率提升 10 倍",
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-32 bg-secondary/30">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
            重新定义
            <br />
            视频学习方式
          </h2>
          <p className="text-xl text-muted-foreground">
            不只是简单的摘要，而是与视频深度绑定的交互式知识图谱
          </p>
        </div>

        {/* Features grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group relative p-8 bg-card rounded-2xl border border-border/50 hover:border-border transition-all duration-300 hover:shadow-card"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Icon */}
              <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center mb-6 group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                <feature.icon className="w-6 h-6" />
              </div>

              {/* Content */}
              <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
