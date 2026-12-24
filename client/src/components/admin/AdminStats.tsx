
interface AdminStatsProps {
  totalMatches: number;
  liveMatches: number;
  upcomingMatches: number;
  completedMatches: number;
}

const AdminStats = ({
  totalMatches,
  liveMatches,
  upcomingMatches,
  completedMatches,
}: AdminStatsProps) => {
  const stats = [
    {
      title: "Total Matches",
      value: totalMatches,
      color: "border-blue-500",
    },
    {
      title: "Live Matches",
      value: liveMatches,
      color: "border-red-500",
    },
    {
      title: "Upcoming Matches",
      value: upcomingMatches,
      color: "border-yellow-500",
    },
    {
      title: "Completed Matches",
      value: completedMatches,
      color: "border-green-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
      {stats.map((stat) => (
        <div
          key={stat.title}
          className={`bg-white rounded-xl shadow-sm p-6 border-l-4 ${stat.color}`}
        >
          <p className="text-sm text-slate-500 font-medium">
            {stat.title}
          </p>

          <h3 className="text-3xl font-bold text-slate-900 mt-2">
            {stat.value}
          </h3>
        </div>
      ))}
    </div>
  );
};

export default AdminStats;
