import React from 'react';
import { Building2, MapPin, Users, Activity } from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";

interface HospitalStatsCardsProps {
  totalHospitals: number;
  totalClusters: number;
  totalRegions: number;
}

const HospitalStatsCards: React.FC<HospitalStatsCardsProps> = ({
  totalHospitals,
  totalClusters,
  totalRegions,
}) => {
  const stats = [
    {
      label: 'Total Hospitals',
      value: totalHospitals,
      icon: Building2,
      color: 'bg-[#E02020]/10 text-[#E02020]',
    },
    {
      label: 'Hospital Clusters',
      value: totalClusters,
      icon: Users,
      color: 'bg-blue-100 text-blue-600',
    },
    {
      label: 'Regions Covered',
      value: totalRegions,
      icon: MapPin,
      color: 'bg-green-100 text-green-600',
    },
    {
      label: 'Network Status',
      value: 'Active',
      icon: Activity,
      color: 'bg-emerald-100 text-emerald-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <Card key={stat.label} className="border-0 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4 flex items-center gap-4">
            <div className={`p-3 rounded-xl ${stat.color}`}>
              <stat.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-gray-500">{stat.label}</p>
              <p className="text-xl font-bold text-[#333333]">{stat.value}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default HospitalStatsCards;
