
'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { api } from '@/app/_lib/api.client';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';

import { Bar } from 'react-chartjs-2';
import { useQuery } from '@tanstack/react-query';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const labels = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

const ticketsPerPage = 100;
const persianDateFormatter = new Intl.DateTimeFormat(
  'en-US-u-ca-persian-nu-latn',
  {
    month: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Tehran',
  },
);

function getPersianMonthAndYear(dateValue: Date | string) {
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;

  const parts = persianDateFormatter.formatToParts(date);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const year = Number(parts.find((part) => part.type === 'year')?.value);

  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(year)
  ) {
    return null;
  }

  return { month, year };
}

async function fetchMonthlyComplaintCounts(year: number) {
  const counts = labels.map(() => 0);
  let page = 1;

  while (true) {
    const result = await api.client.get('/tickets', {
      query: { page, limit: ticketsPerPage },
    });

    for (const ticket of result.items) {
      const date = getPersianMonthAndYear(String(ticket.createdAt));
      if (!date) {
        throw new Error('Ticket response contains an invalid creation date');
      }
      if (date.year === year) counts[date.month - 1] += 1;
    }

    if (
      result.items.length === 0 ||
      result.page * result.limit >= result.total
    ) {
      return counts;
    }

    page += 1;
  }
}

export default function ChartCompaints() {
  const [isDark, setIsDark] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const currentPersianYear = getPersianMonthAndYear(new Date())?.year;
  const complaintsQuery = useQuery({
    queryKey: [
      ...api.get('/tickets').queryOptions.queryKey,
      'monthly-complaint-counts',
      currentPersianYear,
    ],
    queryFn: () => {
      if (currentPersianYear === undefined) {
        throw new Error('Could not determine the current Persian year');
      }
      return fetchMonthlyComplaintCounts(currentPersianYear);
    },
  });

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

  const data = complaintsQuery.data
    ? {
        labels,
        datasets: [
          {
            label: 'تعداد شکایات',
            data: complaintsQuery.data,
            backgroundColor: labels.map((_, index) =>
              index % 2 === 0 ? '#bcff40' : isDark ? '#ffffff' : '#000000',
            ),
            hoverBackgroundColor: labels.map((_, index) =>
              index % 2 === 0 ? '#d2ff80' : isDark ? '#d9d9d9' : '#333333',
            ),
            borderRadius: 16,
            borderSkipped: false,
            barThickness: 40,
          },
        ],
      }
    : null;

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
      {complaintsQuery.isLoading ? (
        <p dir="rtl" className="flex h-full items-center justify-center">
          در حال دریافت آمار شکایت‌ها...
        </p>
      ) : complaintsQuery.isError || !data ? (
        <p
          dir="rtl"
          role="alert"
          className="flex h-full items-center justify-center"
        >
          دریافت آمار شکایت‌ها ناموفق بود.
        </p>
      ) : (
        <Bar data={data} options={options} />
      )}
    </motion.div>
  );
}
