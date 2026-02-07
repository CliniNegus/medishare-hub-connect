import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Building2 } from 'lucide-react';

interface Cluster {
  id: string;
  name: string;
  description: string | null;
  region: string;
  hospitalCount: number;
}

interface HospitalClusterOverviewProps {
  clusters: Cluster[];
  selectedCluster: string | null;
  onSelectCluster: (clusterId: string | null) => void;
}

const HospitalClusterOverview: React.FC<HospitalClusterOverviewProps> = ({
  clusters,
  selectedCluster,
  onSelectCluster,
}) => {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold text-[#333333] flex items-center gap-2">
          <MapPin className="h-5 w-5 text-[#E02020]" />
          Hospital Clusters
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <button
          onClick={() => onSelectCluster(null)}
          className={`w-full text-left p-3 rounded-lg transition-colors text-sm ${
            selectedCluster === null
              ? 'bg-[#E02020] text-white'
              : 'bg-gray-50 hover:bg-gray-100 text-[#333333]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-medium">All Clusters</span>
            <Badge variant="secondary" className={selectedCluster === null ? 'bg-white/20 text-white' : ''}>
              {clusters.reduce((sum, c) => sum + c.hospitalCount, 0)}
            </Badge>
          </div>
        </button>
        {clusters.map((cluster) => (
          <button
            key={cluster.id}
            onClick={() => onSelectCluster(cluster.id)}
            className={`w-full text-left p-3 rounded-lg transition-colors text-sm ${
              selectedCluster === cluster.id
                ? 'bg-[#E02020] text-white'
                : 'bg-gray-50 hover:bg-gray-100 text-[#333333]'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-medium">{cluster.name}</span>
              <Badge variant="secondary" className={selectedCluster === cluster.id ? 'bg-white/20 text-white' : ''}>
                <Building2 className="h-3 w-3 mr-1" />
                {cluster.hospitalCount}
              </Badge>
            </div>
            {cluster.description && (
              <p className={`text-xs ${selectedCluster === cluster.id ? 'text-white/80' : 'text-gray-500'}`}>
                {cluster.description}
              </p>
            )}
            <p className={`text-xs mt-1 ${selectedCluster === cluster.id ? 'text-white/70' : 'text-gray-400'}`}>
              {cluster.region}
            </p>
          </button>
        ))}
      </CardContent>
    </Card>
  );
};

export default HospitalClusterOverview;
