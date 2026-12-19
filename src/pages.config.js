/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import { lazyWithRetry as lazy } from '@/lib/lazyWithRetry';

const AIAssistant = lazy(() => import('./pages/AIAssistant'));
const AIBudget = lazy(() => import('./pages/AIBudget'));
const AIPlanning = lazy(() => import('./pages/AIPlanning'));
const AIReports = lazy(() => import('./pages/AIReports'));
const AISearch = lazy(() => import('./pages/AISearch'));
const Agenda = lazy(() => import('./pages/Agenda'));
const AuditLog = lazy(() => import('./pages/AuditLog'));
const Automations = lazy(() => import('./pages/Automations'));
const Availability = lazy(() => import('./pages/Availability'));
const BatteryCalc = lazy(() => import('./pages/BatteryCalc'));
const BusinessCards = lazy(() => import('./pages/BusinessCards'));
const Catalogs = lazy(() => import('./pages/Catalogs'));
const ClientPortal = lazy(() => import('./pages/ClientPortal'));
const ColdRoomCalc = lazy(() => import('./pages/ColdRoomCalc'));
const Simulador = lazy(() => import('./pages/Simulador'));
const ContactDetail = lazy(() => import('./pages/ContactDetail'));
const Contacts = lazy(() => import('./pages/Contacts'));
const CodigosError = lazy(() => import('./pages/CodigosError'));
const PresionesGas = lazy(() => import('./pages/PresionesGas'));
const DocumentTemplates = lazy(() => import('./pages/DocumentTemplates'));
const Documents = lazy(() => import('./pages/Documents'));
const ElectricalCalc = lazy(() => import('./pages/ElectricalCalc'));
const EquipmentFailureHistory = lazy(() => import('./pages/EquipmentFailureHistory'));
const ExportData = lazy(() => import('./pages/ExportData'));
const Home = lazy(() => import('./pages/Home'));
const IncidentManagement = lazy(() => import('./pages/IncidentManagement'));
const Inventory = lazy(() => import('./pages/Inventory'));
const LegalDocs = lazy(() => import('./pages/LegalDocs'));
const Maintenance = lazy(() => import('./pages/Maintenance'));
const MaintenancePlanning = lazy(() => import('./pages/MaintenancePlanning'));
const Manuals = lazy(() => import('./pages/Manuals'));
const FichasMaquinas = lazy(() => import('./pages/FichasMaquinas'));
const Notes = lazy(() => import('./pages/Notes'));
const ProjectTimeline = lazy(() => import('./pages/ProjectTimeline'));
const Projects = lazy(() => import('./pages/Projects'));
const Regulations = lazy(() => import('./pages/Regulations'));
const Reports = lazy(() => import('./pages/Reports'));
const SAT = lazy(() => import('./pages/SAT'));
const SmartReminders = lazy(() => import('./pages/SmartReminders'));
const SolarBatteryCalc = lazy(() => import('./pages/SolarBatteryCalc'));
const SolarCalc = lazy(() => import('./pages/SolarCalc'));
const SparePartsManager = lazy(() => import('./pages/SparePartsManager'));
const Suppliers = lazy(() => import('./pages/Suppliers'));
const TechnicianFieldWork = lazy(() => import('./pages/TechnicianFieldWork'));
const TecniciansRoutes = lazy(() => import('./pages/TecniciansRoutes'));
const ThermalCalc = lazy(() => import('./pages/ThermalCalc'));
const CargasTermicasPlano = lazy(() => import('./pages/CargasTermicasPlano'));
const CompanyConfig = lazy(() => import('./pages/CompanyConfig'));
const EquipmentDiaryPage = lazy(() => import('./pages/EquipmentDiaryPage'));
const SATChat = lazy(() => import('./pages/SATChat'));
const SATCalendar = lazy(() => import('./pages/SATCalendar'));
const TechnicianDay = lazy(() => import('./pages/TechnicianDay'));
const ACPlanAnalysis = lazy(() => import('./pages/ACPlanAnalysis'));
const ACPotenciaCalc = lazy(() => import('./pages/ACPotenciaCalc'));
const ContactForm = lazy(() => import('./pages/ContactForm'));
const DanfossTools = lazy(() => import('./pages/DanfossTools'));
const GasSuppliers = lazy(() => import('./pages/GasSuppliers'));
const GasesRefrigerantes = lazy(() => import('./pages/GasesRefrigerantes'));
const GaleriaImagenes = lazy(() => import('./pages/GaleriaImagenes'));
const CADCraft = lazy(() => import('./pages/CADCraft'));
const CuadroElectrico = lazy(() => import('./pages/CuadroElectrico'));
const Instalaciones = lazy(() => import('./pages/Instalaciones'));
const Memorias = lazy(() => import('./pages/Memorias'));
const PlanGamas = lazy(() => import('./pages/PlanGamas'));
const InstrumentosTaller = lazy(() => import('./pages/InstrumentosTaller'));
const LicenseActivation = lazy(() => import('./pages/LicenseActivation'));
const LicenseRenewal = lazy(() => import('./pages/LicenseRenewal'));
const MultiAreaCalc = lazy(() => import('./pages/MultiAreaCalc'));
const RefrigerantEquiv = lazy(() => import('./pages/RefrigerantEquiv'));
const SharingWarning = lazy(() => import('./pages/SharingWarning'));
const UpdateCenter = lazy(() => import('./pages/UpdateCenter'));
const Novedades = lazy(() => import('./pages/Novedades'));
const CentroIA = lazy(() => import('./pages/CentroIA'));
const NotasInformativas = lazy(() => import('./pages/NotasInformativas'));
const ModuloIA = lazy(() => import('./pages/ModuloIA'));
const AISupport = lazy(() => import('./pages/AISupport'));
const DiagnosticoCarga = lazy(() => import('./pages/DiagnosticoCarga'));
const TablasRefrigerantes = lazy(() => import('./pages/TablasRefrigerantes'));
const PlanoIA = lazy(() => import('./pages/PlanoIA'));
const RepartoDia = lazy(() => import('./pages/RepartoDia'));
const PanelesNegocio = lazy(() => import('./pages/PanelesNegocio'));
const CalculoCamaraGPT = lazy(() => import('./pages/CalculoCamaraGPT'));
const Visor3DGPT = lazy(() => import('./pages/Visor3DGPT'));
import __Layout from './Layout.jsx';


export const PAGES = {
    "AIAssistant": AIAssistant,
    "AIBudget": AIBudget,
    "AIPlanning": AIPlanning,
    "AIReports": AIReports,
    "AISearch": AISearch,
    "Agenda": Agenda,
    "AuditLog": AuditLog,
    "Automations": Automations,
    "Availability": Availability,
    "BatteryCalc": BatteryCalc,
    "BusinessCards": BusinessCards,
    "Catalogs": Catalogs,
    "ClientPortal": ClientPortal,
    "ColdRoomCalc": ColdRoomCalc,
    "Simulador": Simulador,
    "ContactDetail": ContactDetail,
    "Contacts": Contacts,
    "CodigosError": CodigosError,
    "PresionesGas": PresionesGas,
    "DocumentTemplates": DocumentTemplates,
    "Documents": Documents,
    "ElectricalCalc": ElectricalCalc,
    "EquipmentFailureHistory": EquipmentFailureHistory,
    "ExportData": ExportData,
    "Home": Home,
    "IncidentManagement": IncidentManagement,
    "Inventory": Inventory,
    "LegalDocs": LegalDocs,
    "Maintenance": Maintenance,
    "MaintenancePlanning": MaintenancePlanning,
    "Manuals": Manuals,
    "FichasMaquinas": FichasMaquinas,
    "Notes": Notes,
    "ProjectTimeline": ProjectTimeline,
    "Projects": Projects,
    "Regulations": Regulations,
    "Reports": Reports,
    "SAT": SAT,
    "SmartReminders": SmartReminders,
    "SolarBatteryCalc": SolarBatteryCalc,
    "SolarCalc": SolarCalc,
    "SparePartsManager": SparePartsManager,
    "Suppliers": Suppliers,
    "TechnicianFieldWork": TechnicianFieldWork,
    "TecniciansRoutes": TecniciansRoutes,
    "ThermalCalc": ThermalCalc,
    "CargasTermicasPlano": CargasTermicasPlano,
    "CompanyConfig": CompanyConfig,
    "EquipmentDiaryPage": EquipmentDiaryPage,
    "SATChat": SATChat,
    "SATCalendar": SATCalendar,
    "TechnicianDay": TechnicianDay,
    "ACPlanAnalysis": ACPlanAnalysis,
    "ACPotenciaCalc": ACPotenciaCalc,
    "ContactForm": ContactForm,
    "DanfossTools": DanfossTools,
    "GasSuppliers": GasSuppliers,
    "GasesRefrigerantes": GasesRefrigerantes,
    "GaleriaImagenes": GaleriaImagenes,
    "CADCraft": CADCraft,
    "CuadroElectrico": CuadroElectrico,
    "Instalaciones": Instalaciones,
    "Memorias": Memorias,
    "PlanGamas": PlanGamas,
    "InstrumentosTaller": InstrumentosTaller,
    "LicenseActivation": LicenseActivation,
    "LicenseRenewal": LicenseRenewal,
    "MultiAreaCalc": MultiAreaCalc,
    "RefrigerantEquiv": RefrigerantEquiv,
    "SharingWarning": SharingWarning,
    "UpdateCenter": UpdateCenter,
    "Novedades": Novedades,
    "CentroIA": CentroIA,
    "NotasInformativas": NotasInformativas,
    "ModuloIA": ModuloIA,
    "AISupport": AISupport,
    "DiagnosticoCarga": DiagnosticoCarga,
    "TablasRefrigerantes": TablasRefrigerantes,
    "PlanoIA": PlanoIA,
    "RepartoDia": RepartoDia,
    "PanelesNegocio": PanelesNegocio,
    "CalculoCamaraGPT": CalculoCamaraGPT,
    "Visor3DGPT": Visor3DGPT,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};