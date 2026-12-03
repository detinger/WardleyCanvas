import { Link } from 'react-router-dom';

import PageLayout from '@/components/shell/PageLayout';

export default function NotFoundPage() {
  return (
    <PageLayout title="Page not found" intro="There is nothing at this address.">
      <p>
        <Link to="/">Go to the overview</Link> or <Link to="/maps">open your maps</Link>.
      </p>
    </PageLayout>
  );
}
