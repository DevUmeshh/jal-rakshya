import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui';

export default function InsightsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="District Insights"
        lead="Sector demand breakdown and station map across Nashik district."
      />
      <Link to="/" className="text-river underline font-semibold">
        Back to Home
      </Link>
    </div>
  );
}
