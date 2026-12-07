import React, { useState } from 'react';
import { Navbar } from '../components/public/Navbar';
import { HeroAndStats } from '../components/public/HeroAndStats';
import { AboutAndPrincipal } from '../components/public/AboutAndPrincipal';
import { ProgramsAndAdmissions } from '../components/public/ProgramsAndAdmissions';
import { AdmissionFormSection } from '../components/public/AdmissionFormSection';
import { NoticesAndResults } from '../components/public/NoticesAndResults';
import { FacultyAndGallery } from '../components/public/FacultyAndGallery';
import { ContactAndFooter } from '../components/public/ContactAndFooter';
import { Notice } from '../types/college';

export const PublicHome: React.FC = () => {
  const [selectedProgram, setSelectedProgram] = useState<string>('');
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />
      <main className="flex-1">
        <HeroAndStats onSelectNotice={setSelectedNotice} />
        <AboutAndPrincipal />
        <ProgramsAndAdmissions onSelectProgramForApply={setSelectedProgram} />
        <AdmissionFormSection selectedProgram={selectedProgram} />
        <NoticesAndResults
          selectedNotice={selectedNotice}
          onSelectNotice={setSelectedNotice}
        />
        <FacultyAndGallery />
        <ContactAndFooter />
      </main>
    </div>
  );
};
