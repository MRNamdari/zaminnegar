import type { FC } from 'react';

interface WorkflowDiagramProps {
  steps: { title: string; description: string }[];
}

const WorkflowDiagram: FC<WorkflowDiagramProps> = ({ steps }) => (
  <ol className="grid gap-5 sm:grid-cols-3">
    {steps.map((step, index) => (
      <li
        key={step.title}
        data-landing-card=""
        className="neu neu-flat neu-interactive relative rounded-xl bg-background p-6 text-right"
      >
        {index > 0 && (
          <div
            className="absolute 
            size-0
            z-10
            sm:right-0 sm:translate-x-full  
            sm:border-y-8 sm:border-y-transparent sm:border-l-10
            not-sm:top-0 not-sm:-translate-y-full
            not-sm:border-x-8 not-sm:border-x-transparent not-sm:border-b-10
          border-white"
          ></div>
        )}
        <h3 className="font-bold text-[#183d2d] flex items-center gap-4">
          <span className="flex items-center px-2 py-1 justify-center rounded-full neu neu-inset neu-depth-[1px] neu-surface-emerald-100 text-lg text-[#173b29]">
            {step.title}
          </span>
        </h3>
        <p className="mt-2 text-sm leading-7 text-[#647267] text-justify">
          {step.description}
        </p>
      </li>
    ))}
  </ol>
);

export default WorkflowDiagram;
