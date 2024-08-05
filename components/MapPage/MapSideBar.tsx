import React from "react";

const MapSidebar = ({ routes, onSelectRoute }) => {
  return (
    <div className="w-full md:w-64 bg-gray-100 md:h-screen shadow-md p-4 rounded-md">
      <h2 className="text-lg font-semibold">路線 gpx</h2>
      <ul className="mt-2 rounded-md">
        {routes.map((route) => (
          <li
            key={route}
            className="cursor-pointer p-2 hover:bg-gray-200 rounded-md"
            onClick={() => onSelectRoute(route)}
          >
            {route}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default MapSidebar;
