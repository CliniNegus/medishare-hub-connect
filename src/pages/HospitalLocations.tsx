import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HospitalList } from "@/components/hospitals/HospitalList";
import HospitalStatsCards from "@/components/hospitals/HospitalStatsCards";
import HospitalClusterOverview from "@/components/hospitals/HospitalClusterOverview";
import HospitalSearchBar from "@/components/hospitals/HospitalSearchBar";
import { HospitalMap } from "@/components/hospitals/HospitalMap";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, List } from 'lucide-react';
import { Skeleton } from "@/components/ui/skeleton";

const HospitalLocations = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCluster, setSelectedCluster] = useState<string | null>(null);

  const { data: hospitals, isLoading } = useQuery({
    queryKey: ['hospitals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hospitals')
        .select(`
          *,
          hospital_clusters (
            id,
            name,
            description,
            region
          )
        `);
      if (error) throw error;
      return data;
    }
  });

  const { data: clusters } = useQuery({
    queryKey: ['hospital-clusters'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hospital_clusters')
        .select('*');
      if (error) throw error;
      return data;
    }
  });

  // Derive cluster data with hospital counts
  const clusterData = useMemo(() => {
    if (!clusters || !hospitals) return [];
    return clusters.map((cluster) => ({
      id: cluster.id,
      name: cluster.name,
      description: cluster.description,
      region: cluster.region,
      hospitalCount: hospitals.filter((h) => h.cluster_id === cluster.id).length,
    }));
  }, [clusters, hospitals]);

  // Filter hospitals by search and cluster
  const filteredHospitals = useMemo(() => {
    if (!hospitals) return [];
    return hospitals.filter((hospital) => {
      const matchesSearch =
        !searchTerm ||
        hospital.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        hospital.address.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCluster = !selectedCluster || hospital.cluster_id === selectedCluster;
      return matchesSearch && matchesCluster;
    });
  }, [hospitals, searchTerm, selectedCluster]);

  // Unique regions
  const uniqueRegions = useMemo(() => {
    if (!clusters) return 0;
    return new Set(clusters.map((c) => c.region)).size;
  }, [clusters]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#333333]">Hospital Network</h1>
        <p className="text-sm text-gray-500 mt-1">
          Browse and explore hospitals in the CliniBuilds network
        </p>
      </div>

      {/* Stats */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : (
        <HospitalStatsCards
          totalHospitals={hospitals?.length || 0}
          totalClusters={clusters?.length || 0}
          totalRegions={uniqueRegions}
        />
      )}

      {/* Search */}
      <HospitalSearchBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        resultCount={filteredHospitals.length}
      />

      {/* Main Content: Cluster sidebar + Hospital list/map */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Cluster Filter Sidebar */}
        <div className="lg:col-span-1">
          <HospitalClusterOverview
            clusters={clusterData}
            selectedCluster={selectedCluster}
            onSelectCluster={setSelectedCluster}
          />
        </div>

        {/* Hospital Content */}
        <div className="lg:col-span-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <Tabs defaultValue="list" className="w-full">
                <TabsList className="mb-4">
                  <TabsTrigger value="list" className="flex items-center gap-1.5">
                    <List className="h-4 w-4" />
                    List View
                  </TabsTrigger>
                  <TabsTrigger value="map" className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    Map View
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="list">
                  <HospitalList hospitals={filteredHospitals} isLoading={isLoading} />
                </TabsContent>
                <TabsContent value="map" className="w-full">
                  <HospitalMap hospitals={filteredHospitals} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default HospitalLocations;
