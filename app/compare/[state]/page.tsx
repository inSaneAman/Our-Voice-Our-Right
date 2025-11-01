interface PageProps {
  params: {
    state: string;
  };
}

export default function ComparePage({ params }: PageProps) {
  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">
        Compare Districts: {params.state}
      </h1>
      <p className="text-gray-600">Compare metrics across districts in this state.</p>
    </div>
  );
}

