import type { FC } from 'react';

import LandingHeader from './shared/LandingHeader';
import LandingFooter from './shared/LandingFooter';

import HeroSection from './sections/HeroSection';
import PlatformOverviewSection from './sections/PlatformOverviewSection';
import GeospatialIntelligenceSection from './sections/GeospatialIntelligenceSection';
import LandHierarchySection from './sections/LandHierarchySection';
import ProjectManagementSection from './sections/ProjectManagementSection';
import ParcelManagementSection from './sections/ParcelManagementSection';
import OwnershipManagementSection from './sections/OwnershipManagementSection';
import DocumentManagementSection from './sections/DocumentManagementSection';
import AnalyticsReportingSection from './sections/AnalyticsReportingSection';
import SecurityAccessSection from './sections/SecurityAccessSection';
import WhyZaminNegarSection from './sections/WhyZaminNegarSection';
import GetStartedSection from './sections/GetStartedSection';

const LandingPage: FC = () => {
  return (
    <>
      <LandingHeader />

      <main>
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
      </main>

      <LandingFooter />
    </>
  );
};

export default LandingPage;
