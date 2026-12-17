
'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { FileText } from 'lucide-react';

ChartJS.register(ArcElement, Tooltip, Legend);

export function Doghnut() {
  const [isDark, setIsDark] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const updateTheme = () => {
      setIsDark(document.documentElement.getAttribute('data-theme') === 'dark');
    };

    updateTheme();

    window.addEventListener('app-theme-change', updateTheme);

    return () => {
      window.removeEventListener('app-theme-change', updateTheme);
    };
  }, []);

  const chartData = {
    labels: ['تایید شده', 'درانتظاربررسی', 'لغو شده'],
    datasets: [
      {
        label: 'مدرک',
        data: [60, 25, 15],

        backgroundColor: isDark
          ? ['#ffffff', '#bcff40', '#292929']
          : ['#000000', '#bcff40', '#e9ebe5'],

        hoverBackgroundColor: isDark
          ? ['#d9d9d9', '#d2ff80', '#404040']
          : ['#333333', '#d2ff80', '#f4f6f1'],

        borderWidth: 0,
        spacing: 4,
        borderRadius: 8,
      },
    ],
  };

  return (
    <motion.div
      className="w-full h-full"
      initial={shouldReduceMotion ? false : { opacity: 0.85 }}
      animate={{ opacity: 1 }}
      transition={{
        duration: 0.2,
        ease: 'easeOut',
      }}
    >
      <h2 className="text-xl font-semibold mr-2 flex flex-row-reverse gap-2">
        <FileText /> وضعیت اسناد
      </h2>

      <Doughnut
        data={chartData}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: '50%',
          radius: '80%',

          animation: {
            animateRotate: true,
            animateScale: true,
            duration: 800,
            easing: 'easeOutQuart',
            delay: 200,
          },

          transitions: {
            active: {
              animation: {
                duration: 300,
              },
            },
          },

          plugins: {
            legend: {
              display: true,
              position: 'right',
              align: 'center',
              rtl: true,
              textDirection: 'rtl',
              labels: {
                color: isDark ? '#ffffff' : '#000000',
                usePointStyle: true,
                pointStyle: 'rectRounded',
                boxWidth: 12,
                boxHeight: 12,
                padding: 20,
                font: {
                  family: 'IRANYekanX',
                  weight: 'bold',
                  size: 13,
                },
              },
            },

            tooltip: {
              enabled: true,
              animation: {
                duration: 300,
              },
              usePointStyle: true,
              boxWidth: 12,
              boxHeight: 12,
              boxPadding: 6,
            },
          },

          hover: {
            mode: 'nearest',
            intersect: true,
          },
        }}
      />
    </motion.div>
  );
}
