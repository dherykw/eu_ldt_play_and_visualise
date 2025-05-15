import { useEffect } from "react";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

export const Dashboard = function dashboard() {
    const { setBreadcrumbs } = useBreadcrumb();
  
    useEffect(() => {
      setBreadcrumbs([]);
    }, [setBreadcrumbs]);
  
  return <div>Dashboard</div>;
};

export default Dashboard;
