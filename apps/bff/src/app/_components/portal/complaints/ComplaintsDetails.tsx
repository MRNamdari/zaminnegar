'use client'

import { api } from '@/app/_lib/api.client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { containerVariants } from '../../animation-variants';


type ComplaintStatus = 'pending' | 'in-progress' | 'resolved';

type Complaint = {
  id: string;
  title: string;
  subject: string;
  description: string;
  status: ComplaintStatus;
  createAt: string;
};

const mockData: Complaint[] = [
  {
    id: '1',
    title: 'درخواست بررسی مرز قطعه',
    subject: 'مشکلات مربوط به قطعه',
    description: 'لورم ایپسوم متن ساختگی با تولید سادگی نامفهوم از صنعت چاپ، و با استفاده از طراحان گرافیک است، چاپگرها و متون بلکه روزنامه و مجله در ستون و سطرآنچنان که لازم است، و برای شرایط فعلی تکنولوژی مورد نیاز، و کاربردهای متنوع با هدف بهبود ابزارهای کاربردی می باشد، کتابهای زیادی در شصت و سه درصد گذشته حال و آینده، شناخت فراوان جامعه و متخصصان را می طلبد، تا با نرم افزارها شناخت بیشتری را برای طراحان رایانه ای علی الخصوص طراحان خلاقی، و فرهنگ پیشرو در زبان فارسی ایجاد کرد، در این صورت می توان امید داشت که تمام و دشواری موجود در ارائه راهکارها، و شرایط سخت تایپ به پایان رسد و زمان مورد نیاز شامل حروفچینی دستاوردهای اصلی، و جوابگوی سوالات پیوسته اهل دنیای موجود طراحی اساسا مورد استفاده قرار گیرد.',
    status: 'in-progress',
    createAt: '12/8/1405',
},
{
    id: '2',
    title: 'پیگیری وضعیت مالکیت',
    subject: 'اطلاعات مالکیت',
    description: 'وضعیت مالکیت پس از بارگذاری مدارک هنوز به‌روزرسانی نشده است.',
    status: 'pending',
    createAt: '12/8/1405',
},
{
    id: '3',
    title: 'اصلاح مشخصات زمین',
    subject: 'اطلاعات قطعه',
    description: 'مساحت درج‌شده برای قطعه نیاز به بررسی و اصلاح دارد.',
    status: 'resolved',
    createAt: '12/8/1405',
  },
];

export default function ComplaintsDetails({id}: {id: string}) {

    const data = mockData.find((d) => d.id === id)

    const {data:infoMe} = useQuery(api.get('/auth/me').queryOptions);


    return(
        <motion.div
            dir='rtl'
            variants={containerVariants}
            animate='visible'
            className='w-full flex flex-col gap-7'
        >
            <div className='flex flex-col gap-3'>
                <h2 className='font-bold text-2xl'>
                    عنوان شکایت: {data?.title}
                </h2>
                <p>موضوع: {data?.subject}</p>
            </div>
            <div className='flex flex-col gap-5 pb-25'>
                <div className='box-r-chat max-w-250 bg-surface md:px-10 px-5 md:py-6 py-3 mr-5 rounded-xl rounded-br-none'>
                    <p className='lg:text-xl text-lg font-bold mb-3 text-action-info dark:text-action-primary'>مالک: {infoMe?.username}</p>
                    <p className='font-normal text-text lg:text-lg text-sm text-justify'>{data?.description}</p>
                    <div className='border-t border-border pt-3 mt-3 flex justify-between'>
                        <p className='text-xs text-white'>موضوع: {data?.subject}</p>
                        <p className='text-xs text-white'>{data?.createAt}</p>
                    </div>
                </div>
                <div className='box-l-chat max-w-250 bg-surface-hover md:px-10 px-5 md:py-6 py-3 ml-5 mr-auto rounded-xl rounded-bl-none'>
                    <p className='lg:text-xl text-lg font-bold mb-3 text-action-info dark:text-action-primary'>کارشناس تعاونی</p>
                    <p className='font-normal text-text lg:text-lg text-sm text-justify'>{data?.description}</p>
                    <div className='border-t border-black pt-3 mt-3 flex justify-between'>
                        <p className='text-xs text-text'>پاسخ به: {data?.title}</p>
                        <p className='text-xs text-text'>{data?.createAt}</p>
                    </div>
                </div>
                <div className='box-r-chat max-w-250 bg-surface md:px-10 px-5 md:py-6 py-3 mr-5 rounded-xl rounded-br-none'>
                    <p className='lg:text-xl text-lg font-bold mb-3 text-action-info dark:text-action-primary'>مالک: {infoMe?.username}</p>
                    <p className='font-normal text-text lg:text-lg text-sm text-justify'>{data?.description}</p>
                    <div className='border-t border-border pt-3 mt-3 flex justify-between'>
                        <p className='text-xs text-white'>موضوع: {data?.subject}</p>
                        <p className='text-xs text-white'>{data?.createAt}</p>
                    </div>
                </div>
                <div className='box-l-chat max-w-250 bg-surface-hover md:px-10 px-5 md:py-6 py-3 ml-5 mr-auto rounded-xl rounded-bl-none'>
                    <p className='lg:text-xl text-lg font-bold mb-3 text-action-info dark:text-action-primary'>کارشناس تعاونی</p>
                    <p className='font-normal text-text lg:text-lg text-sm text-justify'>{data?.description}</p>
                    <div className='border-t border-black pt-3 mt-3 flex justify-between'>
                        <p className='text-xs text-text'>پاسخ به: {data?.title}</p>
                        <p className='text-xs text-text'>{data?.createAt}</p>
                    </div>
                </div>
            </div>
        </motion.div>
    )
}
