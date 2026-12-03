import { Link } from 'react-router-dom';

import PageLayout from '@/components/shell/PageLayout';

export default function NotFoundPage() {
  return (
    <PageLayout title="Page not found" intro="There is nothing at this address.">
      <p>
        <Link to="/">Go to Home</Link> to open a project.
      </p>
    </PageLayout>
  );
}
