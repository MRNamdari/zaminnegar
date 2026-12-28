import type { FC } from 'react';
import { BadgeCheck, ClipboardList, MapPinned, Ruler } from 'lucide-react';
import FeatureGrid from '../shared/FeatureGrid';
import SectionContainer from '../shared/SectionContainer';
import SectionHeading from '../shared/SectionHeading';

const ParcelManagementSection: FC = () => (
  <SectionContainer id="parcels" dir="rtl">
    <SectionHeading
      eyebrow="مدیریت قطعات"
      title="برای هر قطعه، تصویری کامل داشته باشید"
      description="مشخصات، موقعیت و سوابق هر زمین را در یک پرونده منظم نگه دارید و با چند انتخاب به اطلاعات موردنیاز برسید."
      align="center"
    />
    <FeatureGrid
      items={[
        {
          icon: MapPinned,
          title: 'موقعیت دقیق',
          description: 'نمایش هر قطعه در بستر نقشه و در ارتباط با محدوده‌های بالادستی.',
        },
        {
          icon: Ruler,
          title: 'مساحت و مرز',
          description: 'ثبت و مشاهده مرزها و مساحت قطعه در کنار مشخصات آن.',
        },
        {
          icon: ClipboardList,
          title: 'پرونده یکپارچه',
          description: 'اطلاعات توصیفی، مدارک و سوابق مرتبط در دسترس تیم.',
        },
        {
          icon: BadgeCheck,
          title: 'سوابق روشن',
          description: 'پیگیری تغییرات و حفظ تصویر به‌روز از اطلاعات هر قطعه.',
        },
      ]}
      columns={4}
    />
  </SectionContainer>
);

export default ParcelManagementSection;
