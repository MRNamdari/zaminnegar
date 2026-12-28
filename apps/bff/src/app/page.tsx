import AnalyticsReportingSection from './_components/landing/sections/AnalyticsReportingSection';
import DocumentManagementSection from './_components/landing/sections/DocumentManagementSection';
import GeospatialIntelligenceSection from './_components/landing/sections/GeospatialIntelligenceSection';
import GetStartedSection from './_components/landing/sections/GetStartedSection';
import HeroSection from './_components/landing/sections/HeroSection';
import LandHierarchySection from './_components/landing/sections/LandHierarchySection';
import OwnershipManagementSection from './_components/landing/sections/OwnershipManagementSection';
import ParcelManagementSection from './_components/landing/sections/ParcelManagementSection';
import PlatformOverviewSection from './_components/landing/sections/PlatformOverviewSection';
import ProjectManagementSection from './_components/landing/sections/ProjectManagementSection';
import SecurityAccessSection from './_components/landing/sections/SecurityAccessSection';
import WhyZaminNegarSection from './_components/landing/sections/WhyZaminNegarSection';
import LandingFooter from './_components/landing/shared/LandingFooter';
import LandingHeader from './_components/landing/shared/LandingHeader';

export default function Home() {
  return (
    <>
      <LandingHeader />

      <main
        dir="rtl"
        className="isolate h-full overflow-y-auto scroll-smooth snap-y snap-mandatory bg-[#f5f3ed] text-[#173b29]"
      >
        <HeroSection />
        <PlatformOverviewSection />
        <GeospatialIntelligenceSection />
        <LandHierarchySection />
        <ProjectManagementSection />
        <ParcelManagementSection />
        <OwnershipManagementSection />
        <DocumentManagementSection />
        <AnalyticsReportingSection />
        <SecurityAccessSection />
        <WhyZaminNegarSection />
        <GetStartedSection />
        <LandingFooter />
      </main>
    </>
  );
}
