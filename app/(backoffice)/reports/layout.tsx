import { ReportProvider } from "./_components/report-provider"

export default function ReportsLayout({ children }: { children: React.ReactNode }) {
  return <ReportProvider>{children}</ReportProvider>
}
