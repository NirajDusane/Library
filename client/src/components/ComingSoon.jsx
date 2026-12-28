// A page that students will get later
import React from "react";
import { Hourglass } from "lucide-react";
import PageHeader from "./ui/PageHeader";
import EmptyState from "./ui/EmptyState";

const ComingSoon = ({ title }) => (
  <div className="page min-h-full bg-cream">
    <PageHeader eyebrow="Student" title={title} />
    <div className="card border-dashed">
      <EmptyState
        icon={Hourglass}
        title="Coming soon"
        description="We are still working on this. Please check back later."
        as="h2"
      />
    </div>
  </div>
);

export default ComingSoon;
