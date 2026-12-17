
'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';

import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const labels = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
];

const values = [42, 55, 30, 50, 40, 20, 35];

export default function ChartCompaints() {
  const [isDark, setIsDark] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const updateTheme = () => {
      setIsDark(
        document.documentElement.getAttribute('data-theme') === 'dark',
      );
    };

    updateTheme();

    window.addEventListener('app-theme-change', updateTheme);

    return () => {
      window.removeEventListener('app-theme-change', updateTheme);
    };
  }, []);

  const textColor = isDark ? '#ffffff' : '#000000';
  const gridColor = isDark ? '#292929' : '#e9ebe5';

  const data = {
    labels,
    datasets: [
      {
        label: 'تعداد شکایات',
        data: values,

        backgroundColor: labels.map((_, index) =>
          index % 2 === 0 ? '#bcff40' : isDark ? '#ffffff' : '#000000',
        ),

        hoverBackgroundColor: labels.map((_, index) =>
          index % 2 === 0 ? '#d2ff80' : isDark ? '#d9d9d9' : '#333333',
        ),

        borderRadius: 16,
        borderSkipped: false,
        barThickness: 50,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,

    animation: {
      duration: 900,
      easing: 'easeOutQuart' as const,
    },

    plugins: {
      legend: {
        display: false,
      },

      tooltip: {
        enabled: true,
        backgroundColor: '#292929',
        titleColor: '#fff',
        bodyColor: '#fff',
        padding: 12,
        titleFont: {
          family: 'IRANYekanX',
        },
        bodyFont: {
          family: 'IRANYekanX',
        },
      },
    },

    scales: {
      x: {
        grid: {
          display: false,
        },
        border: {
          display: false,
        },
        ticks: {
          color: textColor,
          font: {
            family: 'IRANYekanX',
            size: 11,
          },
        },
      },

      y: {
        beginAtZero: true,
        grid: {
          color: gridColor,
        },
        border: {
          display: false,
          dash: [4, 4],
        },
        ticks: {
          color: textColor,
          font: {
            family: 'IRANYekanX',
            size: 11,
          },
          precision: 0,
        },
      },
    },
  };

  return (
    <motion.div
      className="col-span-3 h-full min-h-64 w-full"
      initial={shouldReduceMotion ? false : { opacity: 0.85 }}
      animate={{ opacity: 1 }}
      transition={{
        duration: 0.2,
        ease: 'easeOut',
      }}
    >
      <Bar data={data} options={options} />
    </motion.div>
  );
}
