import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const CTASection = () => {
  return (
    <section className="py-32">
      <div className="max-w-7xl mx-auto px-6">
        <div className="relative overflow-hidden rounded-3xl bg-primary p-12 md:p-20 text-center">
          {/* Background decoration */}
          <div className="absolute top-0 left-0 w-96 h-96 bg-accent/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

          <div className="relative">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-primary-foreground mb-6">
              准备好提升学习效率了吗？
            </h2>
            <p className="text-xl text-primary-foreground/80 mb-10 max-w-2xl mx-auto">
              加入 10,000+ 用户，开始用 AI 重新定义视频学习方式
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button 
                size="lg" 
                className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 rounded-xl px-8 gap-2"
              >
                免费开始使用
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 rounded-xl px-8"
              >
                查看演示
              </Button>
            </div>
            <p className="text-sm text-primary-foreground/60 mt-6">
              无需信用卡 · 每月 3 次免费解析
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
