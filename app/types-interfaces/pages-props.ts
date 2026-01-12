// src\types-interfaces\pages-props.ts

export type SectionKey = 'dashboard' | 'chat' | 'leads' | 'contacts' | 'tasks' | 'drive'| 'calendar' | 'docs' | 'sheets' | 'notifications' | 'error' | 'salesforce';

export type DashboardLayoutProps = {
    sectionKey: SectionKey;
    children?: React.ReactNode;
};

export type HeaderProps = {
    sectionKey: SectionKey;
};