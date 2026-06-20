/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';
import 'leaflet-draw';
import 'leaflet.heat';
import { Search, Plus, User, FileText, Thermometer, Moon, Trash2, Save, Map as MapIcon, Edit3, LogOut, X, Download, Upload, Shield, Lock, Mail, Eye, EyeOff, Layers, Globe, History } from 'lucide-react';
import LoginBackgroundCanvas from './components/LoginBackgroundCanvas';

// --- Types ---
interface Client {
  odp_port: string;
  name: string;
  status: 'ON' | 'OFF';
  signal: number;
  location: [number, number];
  pppoe: string;
  address: string;
  onuMac: string;
  whatsappNumber: string;
  olt: string;
  pon: string;
  isHidden: boolean;
  password?: string;
}

interface ODP {
  id: string;
  location: [number, number];
  clients: Client[];
  isLocked?: boolean;
}

interface DeletedItem {
  type: 'odp' | 'client' | 'path' | 'potential';
  data: any;
  parentOdpId?: string;
  deletedAt: string;
}

interface UserAccess {
  id: string;
  username: string;
  password: string;
  role: 'admin' | 'view';
  allowedTools?: string[];
  createdAt: string;
}

const AVAILABLE_TOOLS = [
  { id: 'add_odp', label: 'Add/Edit ODP & Clients', desc: 'Create, edit, or delete ODP (TJ) junctions and client accounts.' },
  { id: 'potential_client', label: 'Potential Client Management', desc: 'Organize, locate, and manage incoming potential subscriber leads.' },
  { id: 'draw_polyline', label: 'Draw Polyline & Cable Path', desc: 'Draw fiber optic cable pathways and network routing on the map.' },
  { id: 'toggle_heatmap', label: 'Density Heatmap View', desc: 'Display dynamic high-intensity heat maps of subscriber distribution.' },
  { id: 'backup_import', label: 'Import Data Backup', desc: 'Restore active map markers and configurations from JSON backup files.' },
  { id: 'backup_export', label: 'Export Data Backup', desc: 'Generate and download a full system configuration JSON backup file.' },
  { id: 'view_reports', label: 'Network & Client Reports', desc: 'View network statistics, total subscribers, and total fiber line length.' },
  { id: 'recycle_bin', label: 'Recycle Bin Recovery', desc: 'Recover deleted ODP markers or client configurations, or erase permanently.' },
  { id: 'login_check', label: 'Client Portal & Login Check', desc: 'Directly launch test browser window to check client authentication.' },
  { id: 'view_history', label: 'Activity History Logs', desc: 'Audit full chronological user logs, modifications, and system events.' },
  { id: 'support_tickets', label: 'Support Tickets Portal', desc: 'Oversee, dispatch, and resolve subscriber technical support tickets.' }
];

// --- Constants ---
const INITIAL_ODP_DATA: ODP[] = [
  {
    id: "04/02/03/01",
    location: [24.305546, 91.719060],
    clients: [
      { odp_port: "P:01", name: "Lina Daniyanti", status: "ON", signal: -22.5, location: [24.305624, 91.719100], pppoe: "sb00", address: "Sreemangal", onuMac: "HG85", whatsappNumber: "01700000001", olt: 'OLT-1', pon: 'PON-1', isHidden: false },
      { odp_port: "P:02", name: "Eti Handayani", status: "ON", signal: -18.4, location: [24.305601, 91.718863], pppoe: "sb715", address: "Menteng Wadas", onuMac: "EG14", whatsappNumber: "01700000002", olt: 'OLT-1', pon: 'PON-2', isHidden: false },
      { odp_port: "P:03", name: "Sri Hartati", status: "ON", signal: -25.8, location: [24.305608, 91.718731], pppoe: "sb54", address: "Pasar Rumput", onuMac: "ZNF6", whatsappNumber: "01700000003", olt: 'OLT-2', pon: 'PON-1', isHidden: false },
      { odp_port: "P:04", name: "Mohamad Marzudi", status: "OFF", signal: -28.1, location: [24.305624, 91.718628], pppoe: "sb70", address: "Menteng Atas", onuMac: "HG82", whatsappNumber: "01700000004", olt: 'OLT-2', pon: 'PON-2', isHidden: false },
      { odp_port: "P:05", name: "Tk Pertiwi", status: "ON", signal: -26.9, location: [24.305400, 91.719300], pppoe: "sb05", address: "Sreemangal", onuMac: "EG81", whatsappNumber: "01700000005", olt: 'OLT-3', pon: 'PON-3', isHidden: false },
      { odp_port: "P:06", name: "Istriarti", status: "OFF", signal: -29.0, location: [24.305200, 91.718900], pppoe: "sb06", address: "Menteng Wadas", onuMac: "ZNTF", whatsappNumber: "01700000006", olt: 'OLT-3', pon: 'PON-4', isHidden: false },
      { odp_port: "P:07", name: "Fany Pribadi", status: "ON", signal: -20.5, location: [24.305800, 91.718500], pppoe: "sb07", address: "Pasar Rumput", onuMac: "EG14", whatsappNumber: "01700000007", olt: 'OLT-4', pon: 'PON-5', isHidden: false },
      { odp_port: "P:08", name: "Dwi Supriyatin", status: "OFF", signal: -35.0, location: [24.305950, 91.719500], pppoe: "sb08", address: "Menteng Atas", onuMac: "ZNF6", whatsappNumber: "01700000008", olt: 'OLT-4', pon: 'PON-6', isHidden: true }
    ]
  }
];

const ODP_ICON = L.icon({
  iconUrl: 'https://img.icons8.com/?size=100&id=9935&format=png&color=000000',
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40]
});

const POTENTIAL_CLIENT_ICON = L.divIcon({
  html: `<div class="potential-client-icon-inner"><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="#3498db" stroke="white" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" stroke="white" fill="none"/><line x1="12" y1="17" x2="12.01" y2="17" stroke="white" stroke-linecap="round"/></svg></div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
  className: 'potential-client-div-container'
});

export default function App() {
  // --- State ---
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [customUsers, setCustomUsers] = useState<UserAccess[]>(() => {
    try {
      const saved = localStorage.getItem('customUsers');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Filter out "pranto" to ensure it is completely removed from existing local storage
        const filtered = parsed.filter((u: any) => u.username.toLowerCase() !== 'pranto');
        if (parsed.length !== filtered.length) {
          localStorage.setItem('customUsers', JSON.stringify(filtered));
        }
        return filtered;
      }
      return [];
    } catch (e) {
      return [];
    }
  });
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [showUserManagementModal, setShowUserManagementModal] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'view'>('view');
  const [selectedTools, setSelectedTools] = useState<string[]>(['login_check', 'support_tickets']);
  const [userManagementError, setUserManagementError] = useState('');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'view' | null>(null);
  const [loginError, setLoginError] = useState('');
  const [allOdpData, setAllOdpData] = useState<ODP[]>(INITIAL_ODP_DATA);
  const [deletedItems, setDeletedItems] = useState<DeletedItem[]>([]);
  const [totalClients, setTotalClients] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [currentBaseLayer, setCurrentBaseLayer] = useState<'streets' | 'streets-dark' | 'satellite' | 'satellite-dark' | 'hybrid'>('satellite');
  const [showControlPanel, setShowControlPanel] = useState(false);
  const [showTrashModal, setShowTrashModal] = useState(false);
  const [trashSearch, setTrashSearch] = useState('');
  const [activeTrashTab, setActiveTrashTab] = useState<'all' | 'odp' | 'client' | 'path' | 'potential'>('all');
  const [showReportModal, setShowReportModal] = useState(false);
  const [showClientModal, setShowClientModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [showPotentialModal, setShowPotentialModal] = useState(false);
  const [showPathPanel, setShowPathPanel] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  
  const [showBaseLayers, setShowBaseLayers] = useState(false);
  const [showMorePathSettings, setShowMorePathSettings] = useState(false);
  const [showOdpModal, setShowOdpModal] = useState(false);
   const [odpModalMode, setOdpModalMode] = useState<'add' | 'edit'>('add');
  const [odpModalIdInput, setOdpModalIdInput] = useState('');
  const [odpModalTargetCoords, setOdpModalTargetCoords] = useState<L.LatLng | null>(null);
  const [odpModalOriginalId, setOdpModalOriginalId] = useState('');
  
  // Custom Inline Mini Browser States
  const [inlineBrowserUrl, setInlineBrowserUrl] = useState<string | null>(null);
  const [inlineBrowserTitle, setInlineBrowserTitle] = useState<string>('');
  const [inlineBrowserPppoe, setInlineBrowserPppoe] = useState<string>('');
  const [inlineBrowserPassword, setInlineBrowserPassword] = useState<string>('');
  const [copiedUser, setCopiedUser] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);
  const [browserPos, setBrowserPos] = useState({ x: 150, y: 150 });
  const [isBrowserDragging, setIsBrowserDragging] = useState(false);
  const browserDragStart = useRef({ x: 0, y: 0 });
  
  // Custom confirm modal state for handles/iframe environment stability
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });
  
  // Form States
  const [clientForm, setClientForm] = useState({
    odpId: '',
    pppoe: '',
    name: '',
    location: '',
    olt: 'OLT-1',
    pon: 'PON-1',
    number: '',
    mac: '',
    address: '',
    password: '',
    isEdit: false,
    originalPppoe: ''
  });
  
  const [pathForm, setPathForm] = useState({
    title: 'Untitled path',
    description: '',
    cableType: '',
    totalCores: 12,
    usedCores: 0,
    width: 4,
    color: '#00ffff',
    view: { lat: 0, lng: 0, zoom: 0 }
  });

  const [potentialForm, setPotentialForm] = useState({
    latlng: '',
    name: '',
    phone: '',
    notes: '',
    isEdit: false
  });

  // --- Refs ---
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const drawnItemsRef = useRef<L.FeatureGroup>(new L.FeatureGroup());
  const potentialClientsLayerRef = useRef<L.FeatureGroup>(new L.FeatureGroup());
  const heatLayerRef = useRef<any>(null);
  const clientLayersRef = useRef<{ [key: string]: { marker: L.Marker, line: L.Layer } }>({});
  const odpMarkersRef = useRef<{ [key: string]: L.Marker }>({});
  const drawControlRef = useRef<any>(null);
  const currentlyEditingLayerRef = useRef<L.Polyline | null>(null);
  const tempMarkerRef = useRef<L.Marker | null>(null);
  const placingPotentialClientRef = useRef(false);
  const placingOdpRef = useRef(false);
  const ghostOdpMarkerRef = useRef<L.Marker | null>(null);
  const isLoadedRef = useRef(false);
  const autoSaveTimeoutRef = useRef<any>(null);

  const actionsRef = useRef({
    openClientForm: (odpId: string, pppoe: string = '') => {},
    deleteClient: (odpId: string, pppoe: string) => {},
    toggleClientVisibility: (odpId: string, pppoe: string) => {},
    editOdpId: (odpId: string) => {},
    deleteOdp: (odpId: string) => {},
    toggleClientStatus: (odpId: string, pppoe: string, newStatus: 'ON' | 'OFF') => {}
  });

  // --- Effects ---
  useEffect(() => {
    const savedUser = localStorage.getItem('loggedInUser');
    const savedRole = localStorage.getItem('userRole') as 'admin' | 'view' | null;
    if (savedUser && savedRole) {
      setUserRole(savedRole);
      setIsLoggedIn(true);
    }
  }, []);

  const hasAccess = (toolId: string): boolean => {
    if (!isLoggedIn) return false;
    const currentUsername = localStorage.getItem('loggedInUser') || '';
    const nameLower = currentUsername.trim().toLowerCase();
    
    // Check Custom Users list
    const matched = customUsers.find((u) => u.username.toLowerCase() === nameLower);
    if (matched) {
      // If user has admin role, they get full access to everything
      if (matched.role === 'admin') return true;
      // Otherwise list from allowedTools array
      return matched.allowedTools?.includes(toolId) || false;
    }

    // Default System Admin gets everything
    if (nameLower === 'onkur') return true;
    
    // Fallback: If role is admin and no user matches, allow everything. If view, allow limited viewers.
    if (userRole === 'admin') return true;
    return ['login_check', 'view_history', 'support_tickets', 'toggle_heatmap'].includes(toolId);
  };

  useEffect(() => {
    if (isLoggedIn && mapContainerRef.current && !mapRef.current) {
      initMap();
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (mapRef.current) {
      updateHealthDashboard();
      updateHeatmap();
    }
  }, [allOdpData]);

  useEffect(() => {
    (window as any).openInlineBrowser = (url: string, title?: string, clickX?: number, clickY?: number, pppoe?: string, password?: string) => {
      setInlineBrowserUrl(null);
      setTimeout(() => {
        if (pppoe && password) {
          const proxyUrl = `/api/ssc-portal?username=${encodeURIComponent(pppoe)}&password=${encodeURIComponent(password)}`;
          setInlineBrowserUrl(proxyUrl);
        } else {
          setInlineBrowserUrl(url);
        }
        setInlineBrowserTitle(title || 'Sreemangal Broadband');
        setInlineBrowserPppoe(pppoe || '');
        setInlineBrowserPassword(password || '');
        const finalX = Math.max(10, Math.min(window.innerWidth - 360, (clickX || window.innerWidth / 2) + 12));
        const finalY = Math.max(50, Math.min(window.innerHeight - 460, (clickY || window.innerHeight / 2) - 150));
        setBrowserPos({ x: finalX, y: finalY });
      }, 50);
    };
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isBrowserDragging) return;
      const nextX = Math.max(0, Math.min(window.innerWidth - 100, e.clientX - browserDragStart.current.x));
      const nextY = Math.max(40, Math.min(window.innerHeight - 100, e.clientY - browserDragStart.current.y));
      setBrowserPos({ x: nextX, y: nextY });
    };

    const handleMouseUp = () => {
      setIsBrowserDragging(false);
    };

    if (isBrowserDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isBrowserDragging]);

  // --- Map Initialization ---
  const initMap = () => {
    const map = L.map(mapContainerRef.current!, { attributionControl: false }).setView([24.305546, 91.719060], 18);
    mapRef.current = map;
    map.zoomControl.setPosition('topright');

    const disableActiveOdpDraw = () => {
      placingOdpRef.current = false;
      document.body.classList.remove('crosshair-cursor');
      if (ghostOdpMarkerRef.current) {
        map.removeLayer(ghostOdpMarkerRef.current);
        ghostOdpMarkerRef.current = null;
      }
      // @ts-ignore
      if (map._activeOdpDraw) {
        try {
          // @ts-ignore
          map._activeOdpDraw.disable();
        } catch (err) {
          // Ignore
        }
        // @ts-ignore
        delete map._activeOdpDraw;
      }
    };

    const satellite = L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', { maxZoom: 20, subdomains: ['mt0', 'mt1', 'mt2', 'mt3'] });
    satellite.addTo(map);
    setCurrentBaseLayer('satellite');

    map.addLayer(drawnItemsRef.current);
    map.addLayer(potentialClientsLayerRef.current);

    // Heat layer
    // @ts-ignore
    heatLayerRef.current = L.heatLayer([], { radius: 25 });

    // Draw Control
    const drawControl = new L.Control.Draw({
      edit: { featureGroup: drawnItemsRef.current, edit: false, remove: false },
      draw: {
        polygon: false,
        circlemarker: false,
        rectangle: false,
        circle: false,
        polyline: { shapeOptions: { color: '#00ffff', weight: 4 } },
        marker: { icon: ODP_ICON }
      }
    });
    drawControlRef.current = drawControl;

    map.on('draw:created', (event: any) => {
      const layer = event.layer;
      const type = event.layerType;
      
      if (type === 'polyline' && !hasAccess('draw_polyline')) {
        map.removeLayer(layer);
        appendToast('আপনার ফাইবার লাইন আঁকার অ্যাক্সেস নেই!', true);
        return;
      }
      if (type === 'marker' && !hasAccess('add_odp')) {
        map.removeLayer(layer);
        appendToast('আপনার ওডিপি (ODP) যোগ করার অ্যাক্সেস নেই!', true);
        return;
      }

      if (type === 'polyline') {
        drawnItemsRef.current.addLayer(layer);
        layer.options.title = 'Untitled path';
        layer.options.description = '';
        layer.options.color = '#00ffff';
        layer.options.weight = 4;
        layer.options.view = {};
        openPathPanel(layer);
      } else if (type === 'marker') {
        const latlng = layer.getLatLng();
        setOdpModalMode('add');
        setOdpModalIdInput(`ODP-${allOdpData.length + 1}`);
        setOdpModalTargetCoords(latlng);
        setShowOdpModal(true);
        map.removeLayer(layer);
        disableActiveOdpDraw();
      }
    });

    drawnItemsRef.current.on('click', (e: any) => {
      if (e.layer instanceof L.Polyline) {
        openPathPanel(e.layer);
      }
    });

    // Context Menu
    map.on('contextmenu', (e: L.LeafletMouseEvent) => {
      e.originalEvent.preventDefault();

      if (placingOdpRef.current) {
        disableActiveOdpDraw();
        return;
      }

      if (!e || !e.latlng) return;

      const lat = e.latlng.lat.toFixed(6);
      const lng = e.latlng.lng.toFixed(6);
      const coordsText = `${lat}, ${lng}`;
      
      const menu = document.getElementById('context-menu');
      if (menu) {
        menu.style.display = 'block';
        menu.style.left = `${e.containerPoint.x}px`;
        menu.style.top = `${e.containerPoint.y}px`;

        const measureItemHtml = hasAccess('draw_polyline') ? `
          <div class="context-menu-item" id="context-measure">
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2 8.2a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0L15.3 21.3'%3E%3C/path%3E%3C/svg%3E">
            <span>Measure distance</span>
          </div>
          <div class="context-menu-separator"></div>
        ` : '';

        menu.innerHTML = `
          <div class="context-menu-item" id="context-address">
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'/%3E%3Ccircle cx='12' cy='10' r='3'/%3E%3C/svg%3E">
            <span id="address-text">Loading address...</span>
          </div>
          <div class="context-menu-separator"></div>
          ${measureItemHtml}
          <div class="context-menu-item" id="context-coords" title="Click to copy">
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z'/%3E%3Ccircle cx='12' cy='10' r='3'/%3E%3C/svg%3E">
            <span>${coordsText}</span>
          </div>
        `;
        
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
          .then(res => res.json())
          .then(data => {
            const addrSpan = document.getElementById('address-text');
            if (addrSpan) addrSpan.textContent = data.display_name ? `Near ${data.display_name.split(',')[0]}` : 'Address not found';
          })
          .catch(() => {
            const addrSpan = document.getElementById('address-text');
            if (addrSpan) addrSpan.textContent = 'Could not fetch address';
          });

        const measureBtn = document.getElementById('context-measure');
        if (measureBtn && hasAccess('draw_polyline')) {
          measureBtn.onclick = () => {
            // @ts-ignore
            new L.Draw.Polyline(map, drawControlRef.current.options.draw.polyline).enable();
            menu.style.display = 'none';
          };
        }
        
        const coordsBtn = document.getElementById('context-coords');
        if (coordsBtn) {
          coordsBtn.onclick = () => {
            navigator.clipboard.writeText(coordsText).then(() => {
              alert('Coordinates copied to clipboard!');
              menu.style.display = 'none';
            });
          };
        }
      }
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const menu = document.getElementById('context-menu');
      if (menu) menu.style.display = 'none';

      if (placingOdpRef.current) {
        const latlng = e.latlng;
        setOdpModalMode('add');
        setOdpModalIdInput(`ODP-${allOdpData.length + 1}`);
        setOdpModalTargetCoords(latlng);
        setShowOdpModal(true);
        disableActiveOdpDraw();
        return;
      }

      if (placingPotentialClientRef.current) {
        placingPotentialClientRef.current = false;
        document.body.classList.remove('crosshair-cursor');
        const latlng = e.latlng;
        const marker = L.marker(latlng, { icon: POTENTIAL_CLIENT_ICON }).addTo(potentialClientsLayerRef.current);
        tempMarkerRef.current = marker;
        setPotentialForm({
          latlng: `${latlng.lat},${latlng.lng}`,
          name: '',
          phone: '',
          notes: '',
          isEdit: false
        });
        setShowPotentialModal(true);
      }
    });

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      if (placingOdpRef.current) {
        if (!ghostOdpMarkerRef.current) {
          ghostOdpMarkerRef.current = L.marker(e.latlng, {
            icon: ODP_ICON,
            opacity: 0.7,
            interactive: false
          }).addTo(map);
        } else {
          ghostOdpMarkerRef.current.setLatLng(e.latlng);
        }
      } else {
        if (ghostOdpMarkerRef.current) {
          map.removeLayer(ghostOdpMarkerRef.current);
          ghostOdpMarkerRef.current = null;
        }
      }
    });

    map.on('mouseout', () => {
      if (ghostOdpMarkerRef.current) {
        map.removeLayer(ghostOdpMarkerRef.current);
        ghostOdpMarkerRef.current = null;
      }
    });

    // Initial Render
    allOdpData.forEach(odp => renderOdpAndClients(odp, map));
    loadFromLocalStorage(map);
  };

  // --- Render Functions ---
  const renderSingleClient = (client: Client, odpData: ODP, map: L.Map) => {
    if (clientLayersRef.current[client.pppoe]) {
      map.removeLayer(clientLayersRef.current[client.pppoe].line);
      map.removeLayer(clientLayersRef.current[client.pppoe].marker);
    }

    const greenClientIcon = L.icon({
      iconUrl: 'https://img.icons8.com/?size=100&id=85509&format=png&color=00ff0c',
      iconSize: [20, 20],
      iconAnchor: [10, 20],
      popupAnchor: [0, -20]
    });
    const redClientIcon = L.icon({
      iconUrl: 'https://img.icons8.com/?size=100&id=85509&format=png&color=e74c3c',
      iconSize: [20, 20],
      iconAnchor: [10, 20],
      popupAnchor: [0, -20]
    });

    const lineCoordinates: [L.LatLngExpression, L.LatLngExpression] = [odpData.location, client.location];
    let selectedIcon, lineLayer;

    if (client.status === 'ON') {
      lineLayer = L.polyline(lineCoordinates, { color: '#00ff0c', weight: 2.5, className: 'animated-flow-line' }).addTo(map);
      selectedIcon = greenClientIcon;
    } else {
      lineLayer = L.polyline(lineCoordinates, { color: 'red', weight: 2, dashArray: '5, 10', className: 'blinking-line' }).addTo(map);
      selectedIcon = redClientIcon;
    }

    const clientMarker = L.marker(client.location, { icon: selectedIcon, draggable: hasAccess('add_odp') && !odpData.isLocked }).addTo(map);
    const statusText = client.status === 'ON' ? 'ONLINE' : 'OFFLINE';
    const statusClass = client.status === 'ON' ? 'status-online' : 'status-offline';
    
    let onuRxHtml;
    if (client.status === 'ON') {
      const signal = client.signal;
      let signalClass = '', signalMeaning = '', signalIcon = '';
      if (signal >= -24) { signalClass = 'signal-good'; signalMeaning = 'ভালো সিগনাল'; signalIcon = '✅'; }
      else if (signal >= -27) { signalClass = 'signal-warning'; signalMeaning = 'সতর্কতা'; signalIcon = '⚠️'; }
      else { signalClass = 'signal-bad'; signalMeaning = 'খারাপ/বিচ্ছিন্ন'; signalIcon = '❌'; }
      onuRxHtml = `<span class="${signalClass}">${signal} dBm ${signalIcon}</span>`;
    } else {
      onuRxHtml = `<span class="blinking-los font-bold">Los</span>`;
    }

    const passwordValue = client.password ? client.password : 'N/A';

    const clientPopupContent = `
      <div class="popup-container">
        <div class="popup-info-grid">
          <div class="label">TJ:</div><div class="value">${odpData.id} - ${client.odp_port}</div>
          <div class="label">Name:</div><div class="value">${client.name}</div>
          <div class="label">Number:</div><div class="value">${client.whatsappNumber}</div>
          <div class="label">Address:</div><div class="value">${client.address}</div>
          <div class="label">PPPoE:</div>
          <div class="value" style="cursor: pointer; display: flex; align-items: center; gap: 6px;" onclick="navigator.clipboard.writeText('${client.pppoe}').then(() => { const icon = this.querySelector('.copy-icon'); const txt = this.querySelector('.copied-text'); icon.style.display='none'; txt.style.display='inline-block'; setTimeout(() => { icon.style.display='inline-block'; txt.style.display='none'; }, 1200); }).catch(()=>{});" title="Click to copy PPPoE">
            <span style="font-weight: 500;">${client.pppoe}</span>
            <span class="copy-feedback" style="display: flex; align-items: center; align-self: center;">
              <svg class="copy-icon" xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#718096" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block;"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              <span class="copied-text" style="display: none; color: #00c80b; font-size: 10px; font-weight: 600; margin-left: 2px;">Copied!</span>
            </span>
          </div>
          <div class="label">Password:</div>
          <div class="value" style="cursor: pointer; display: flex; align-items: center; gap: 6px;" onclick="navigator.clipboard.writeText('${passwordValue}').then(() => { const icon = this.querySelector('.copy-icon'); const txt = this.querySelector('.copied-text'); icon.style.display='none'; txt.style.display='inline-block'; setTimeout(() => { icon.style.display='inline-block'; txt.style.display='none'; }, 1200); }).catch(()=>{});" title="Click to copy Password">
            <span style="font-weight: 500;">${passwordValue}</span>
            <span class="copy-feedback" style="display: flex; align-items: center; align-self: center;">
              <svg class="copy-icon" xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#718096" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block;"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              <span class="copied-text" style="display: none; color: #00c80b; font-size: 10px; font-weight: 600; margin-left: 2px;">Copied!</span>
            </span>
          </div>
          <div class="label">Onu Mac:</div><div class="value">${client.onuMac}</div>
          <div class="label">Onu RX:</div><div class="value">${onuRxHtml}</div>
          <div class="label">Olt:</div><div class="value">${client.olt || 'N/A'}</div>
          <div class="label">Pon:</div><div class="value">${client.pon || 'N/A'}</div>
          <div class="label">Status:</div>
          <div class="value" style="display: flex; align-items: center; gap: 4px;">
            ${client.status === 'ON' ? `
              <span style="color: #00c80b; font-weight: 700;">ONLINE</span>
              <span style="color: #a0aec0; margin: 0 1px;">/</span>
              <span style="color: #c0392b; font-weight: 500; opacity: 0.35;">OFFLINE</span>
            ` : `
              <span style="color: #00c80b; font-weight: 500; opacity: 0.35;">ONLINE</span>
              <span style="color: #a0aec0; margin: 0 1px;">/</span>
              <span style="color: #c0392b; font-weight: 700;">OFFLINE</span>
            `}
            <button class="check-btn" style="margin-left: 6px; cursor: pointer;" onclick="const pppoe='${client.pppoe}'; navigator.clipboard.writeText(pppoe).catch(()=>{}); const loginUrl='https://sreemangal.sscuit.com/user_module/?username=' + encodeURIComponent(pppoe) + '&user=' + encodeURIComponent(pppoe) + '&login=' + encodeURIComponent(pppoe) + '&id=' + encodeURIComponent(pppoe) + '&userid=' + encodeURIComponent(pppoe) + '&user_id=' + encodeURIComponent(pppoe) + '&uname=' + encodeURIComponent(pppoe) + '&u=' + encodeURIComponent(pppoe) + '&pppoe=' + encodeURIComponent(pppoe) + '&password=' + encodeURIComponent('${passwordValue}') + '&pass=' + encodeURIComponent('${passwordValue}') + '&pwd=' + encodeURIComponent('${passwordValue}') + '&p=' + encodeURIComponent('${passwordValue}'); if (window.openInlineBrowser) { window.openInlineBrowser(loginUrl, 'User: ' + pppoe, event.clientX, event.clientY, pppoe, '${passwordValue}'); } else { window.open(loginUrl, '_blank'); } return false;">CHECK</button>
          </div>
        </div>
      </div>
      <div class="popup-footer">
        <a href="https://wa.me/${client.whatsappNumber}" target="_blank" title="WhatsApp"><img src="https://img.icons8.com/color/48/whatsapp--v1.png" alt="WhatsApp"/></a>
        <button class="open-ticket-btn" data-pppoe="${client.pppoe}" title="Create Trouble Ticket"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23e74c3c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z'/%3E%3Cline x1='12' y1='9' x2='12' y2='13'/%3E%3Cline x1='12' y1='17' x2='12.01' y2='17'/%3E%3C/svg%3E" alt="Create Ticket"/></button>
        <button class="view-history-btn" data-pppoe="${client.pppoe}" title="View Downtime History"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%233498db' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M1 4v6h6'/%3E%3Cpath d='M3.51 15a9 9 0 1 0 2.13-9.36L1 10'/%3E%3C/svg%3E" alt="History"/></button>
      </div>
    `;
    clientMarker.bindPopup(clientPopupContent, { className: 'custom-detailed-popup', minWidth: 320 });
    
    clientMarker.on('popupopen', () => {
      const ticketBtn = document.querySelector(`.open-ticket-btn[data-pppoe="${client.pppoe}"]`) as HTMLButtonElement;
      if (ticketBtn) {
        L.DomEvent.disableClickPropagation(ticketBtn);
        ticketBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          setShowTicketModal(true);
        };
      }
      
      const historyBtn = document.querySelector(`.view-history-btn[data-pppoe="${client.pppoe}"]`) as HTMLButtonElement;
      if (historyBtn) {
        L.DomEvent.disableClickPropagation(historyBtn);
        historyBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          setShowHistoryModal(true);
        };
      }
    });

    clientMarker.on('dragend', (event: any) => {
      const pos = event.target.getLatLng();
      const newLoc: [number, number] = [pos.lat, pos.lng];
      
      // Keep state in sync
      client.location = newLoc;
      setAllOdpData(prev => {
        return prev.map(odp => {
          if (odp.id === odpData.id) {
            return {
              ...odp,
              clients: odp.clients.map(c => {
                if (c.pppoe === client.pppoe) {
                  return { ...c, location: newLoc };
                }
                return c;
              })
            };
          }
          return odp;
        });
      });

      if (lineLayer) {
        lineLayer.setLatLngs([odpData.location, newLoc]);
      }
    });

    clientMarker.bindTooltip(client.pppoe, { permanent: true, direction: 'top', className: 'client-label-tooltip', offset: [0, -20] });
    clientLayersRef.current[client.pppoe] = { marker: clientMarker, line: lineLayer };
  };

  const renderOdpAndClients = (odpData: ODP, map: L.Map) => {
    if (odpMarkersRef.current[odpData.id]) {
      map.removeLayer(odpMarkersRef.current[odpData.id]);
    }

    const odpMarker = L.marker(odpData.location, { icon: ODP_ICON, draggable: hasAccess('add_odp') && !odpData.isLocked }).addTo(map);
    odpMarkersRef.current[odpData.id] = odpMarker;
    
    const updatePopup = () => {
      const content = generateOdpPopupContent(odpData);
      odpMarker.bindPopup(content, { className: 'custom-odp-popup', minWidth: 300 });
    };
    
    updatePopup();

    odpMarker.on('dragend', (event: any) => {
      const pos = event.target.getLatLng();
      const newLoc: [number, number] = [pos.lat, pos.lng];

      // Update state
      odpData.location = newLoc;
      setAllOdpData(prev => {
        return prev.map(odp => {
          if (odp.id === odpData.id) {
            return { ...odp, location: newLoc };
          }
          return odp;
        });
      });

      // Update client connectors dynamically
      odpData.clients.forEach(c => {
        if (!c.isHidden) {
          const cLayers = clientLayersRef.current[c.pppoe];
          if (cLayers && cLayers.line) {
            cLayers.line.setLatLngs([newLoc, c.location]);
          }
        }
      });
    });

    odpMarker.on('popupopen', (event: any) => {
      const popupNode = event.popup.getElement();
      if (!popupNode) return;

      const addBtn = popupNode.querySelector('.add-client-btn') as HTMLButtonElement;
      if (addBtn) {
        L.DomEvent.disableClickPropagation(addBtn);
        addBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          actionsRef.current.openClientForm(odpData.id);
        };
      }
      
      popupNode.querySelectorAll('.delete-client-btn').forEach((btn: any) => {
        L.DomEvent.disableClickPropagation(btn);
        btn.onclick = (e: any) => {
          e.preventDefault();
          e.stopPropagation();
          actionsRef.current.deleteClient(btn.dataset.odpId || odpData.id, btn.dataset.clientPppoe);
        };
      });
      
      popupNode.querySelectorAll('.edit-client-btn').forEach((btn: any) => {
        L.DomEvent.disableClickPropagation(btn);
        btn.onclick = (e: any) => {
          e.preventDefault();
          e.stopPropagation();
          actionsRef.current.openClientForm(btn.dataset.odpId || odpData.id, btn.dataset.clientPppoe);
        };
      });
      
      popupNode.querySelectorAll('.hide-client-btn').forEach((btn: any) => {
        L.DomEvent.disableClickPropagation(btn);
        btn.onclick = (e: any) => {
          e.preventDefault();
          e.stopPropagation();
          actionsRef.current.toggleClientVisibility(btn.dataset.odpId || odpData.id, btn.dataset.clientPppoe);
        };
      });

      popupNode.querySelectorAll('.status-toggle-btn').forEach((btn: any) => {
        L.DomEvent.disableClickPropagation(btn);
        const odpId = btn.dataset.odpId;
        const pppoe = btn.dataset.clientPppoe;
        const currentStatus = btn.dataset.currentStatus;
        
        btn.onclick = (e: any) => {
          e.preventDefault();
          e.stopPropagation();
          const nextStatus = currentStatus === 'ON' ? 'OFF' : 'ON';
          actionsRef.current.toggleClientStatus(odpId, pppoe, nextStatus);
        };
      });
      
      const editOdpBtn = popupNode.querySelector('.edit-odp-btn') as HTMLButtonElement;
      if (editOdpBtn) {
        L.DomEvent.disableClickPropagation(editOdpBtn);
        editOdpBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          actionsRef.current.editOdpId(odpData.id);
        };
      }
      
      const deleteOdpBtn = popupNode.querySelector('.delete-odp-btn') as HTMLButtonElement;
      if (deleteOdpBtn) {
        L.DomEvent.disableClickPropagation(deleteOdpBtn);
        deleteOdpBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          actionsRef.current.deleteOdp(odpData.id);
        };
      }

      const toggleLockBtn = popupNode.querySelector('.toggle-lock-btn') as HTMLButtonElement;
      if (toggleLockBtn) {
        L.DomEvent.disableClickPropagation(toggleLockBtn);
        toggleLockBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          
          setAllOdpData(prev => {
            return prev.map(o => {
              if (o.id === odpData.id) {
                const newLocked = !o.isLocked;
                
                if (newLocked) {
                  odpMarker.dragging?.disable();
                  o.clients.forEach(c => {
                    const layer = clientLayersRef.current[c.pppoe];
                    if (layer && layer.marker) {
                      layer.marker.dragging?.disable();
                    }
                  });
                } else {
                  odpMarker.dragging?.enable();
                  o.clients.forEach(c => {
                    const layer = clientLayersRef.current[c.pppoe];
                    if (layer && layer.marker) {
                      layer.marker.dragging?.enable();
                    }
                  });
                }
                
                // Set lock status directly on object for fast local update before rendering
                o.isLocked = newLocked;
                
                // Update leaflet content and refresh
                setTimeout(() => {
                  const content = generateOdpPopupContent(o);
                  odpMarker.setPopupContent(content);
                  
                  // This is already inside popupopen, so we just run a minor toggle
                  odpMarker.closePopup();
                  odpMarker.openPopup();
                }, 10);

                return { ...o, isLocked: newLocked };
              }
              return o;
            });
          });
        };
      }
    });

    odpData.clients.forEach(client => {
      if (!client.isHidden) {
        renderSingleClient(client, odpData, map);
      }
    });
  };

  const generateOdpPopupContent = (data: ODP) => {
    let clientListHtml = '';
    const visibleClientsCount = data.clients.filter(c => !c.isHidden).length;
    data.clients.forEach(client => {
      const statusClass = client.status === 'ON' ? 'status-on' : 'status-off';
      const hiddenClass = client.isHidden ? 'hidden-client' : '';
      const hideTitle = client.isHidden ? 'Show Client' : 'Hide Client';
      
      const editIconSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="inline-block"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
      `;

      const deleteIconSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="inline-block"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
      `;

      const hideIconSvg = client.isHidden ? `
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="inline-block"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
      ` : `
        <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="inline-block"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
      `;

      const statusToggleHtml = `
        <button class="status-toggle-btn ${client.status === 'ON' ? 'btn-on' : 'btn-off'}" 
          data-odp-id="${data.id}" 
          data-client-pppoe="${client.pppoe}" 
          data-current-status="${client.status}"
          style="margin-right: 4px;"
          title="${client.status === 'ON' ? 'Click to turn OFF' : 'Click to turn ON'}"
        >
          ${client.status}
        </button>
      `;

      const clientActionsHtml = hasAccess('add_odp') ? `
          <div class="client-actions">
            ${statusToggleHtml}
            <button class="client-action-btn edit-client-btn" title="Edit Client" data-odp-id="${data.id}" data-client-pppoe="${client.pppoe}">${editIconSvg}</button>
            <button class="client-action-btn hide-client-btn" title="${hideTitle}" data-odp-id="${data.id}" data-client-pppoe="${client.pppoe}">${hideIconSvg}</button>
            <button class="client-action-btn delete-client-btn" title="Delete Client" data-odp-id="${data.id}" data-client-pppoe="${client.pppoe}">${deleteIconSvg}</button>
          </div>
      ` : '';

      clientListHtml += `
        <div class="odp-client-item ${hiddenClass}">
          <span class="status-dot ${statusClass}"></span>
          <span class="client-port">${client.odp_port}</span>
          <span class="client-name">${client.pppoe}</span>
          ${clientActionsHtml}
        </div>`;
    });

    const lockTitle = data.isLocked ? 'Unlock TJ' : 'Lock TJ';
    const lockIconSvg = data.isLocked ? `
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="inline-block"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
    ` : `
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="inline-block"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>
    `;

    const editHeaderIconSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="inline-block"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
    `;

    const deleteHeaderIconSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="inline-block"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
    `;

    const headerButtonsHtml = hasAccess('add_odp') ? `
            <button class="toggle-lock-btn" data-odp-id="${data.id}" title="${lockTitle}">${lockIconSvg}</button>
            <button class="edit-odp-btn" data-odp-id="${data.id}" title="Edit TJ ID">${editHeaderIconSvg}</button>
            <button class="delete-odp-btn" data-odp-id="${data.id}" title="Delete TJ">${deleteHeaderIconSvg}</button>
    ` : '';

    const addClientBtnHtml = hasAccess('add_odp') ? `
        <button class="add-client-btn" data-odp-id="${data.id}">+ Add Client</button>
    ` : '';

    return `
      <div class="odp-popup-container">
        <div class="odp-header-line" style="display: flex; align-items: center; width: 100%;">
          <span class="status-dot status-odp" style="margin-right: 4px;"></span>
          <span style="font-weight: 600;">TJ:</span>&nbsp;<span class="odp-id" style="display: flex; align-items: center; gap: 6px;">${data.id} <span style="font-weight: 600; font-size: 11px; bg: rgba(9, 132, 227, 0.1); background-color: rgba(9, 132, 227, 0.1); color: #0984e3; padding: 2px 8px; border-radius: 9999px; margin-left: 4px;">${visibleClientsCount}</span></span>
          <div style="margin-left: auto; display: flex; gap: 4px; align-items: center;">
            ${headerButtonsHtml}
          </div>
        </div>
        <hr style="border: none; border-top: 1px solid #eee; margin: 4px 0;">
        ${clientListHtml}
        ${addClientBtnHtml}
      </div>`;
  };

  // --- Logic Functions ---
  const generateCSVReport = (statusFilter: 'ON' | 'OFF' | 'ALL') => {
    let clientsToReport: any[] = [];
    allOdpData.forEach(odp => {
      odp.clients.forEach(client => {
        if (!client.isHidden && (statusFilter === 'ALL' || client.status === statusFilter)) {
          clientsToReport.push({ 
            name: client.name, 
            pppoe: client.pppoe, 
            address: client.address, 
            phone: client.whatsappNumber, 
            status: client.status, 
            signal: client.status === 'ON' ? client.signal : 'N/A', 
            odpId: odp.id, 
            odpPort: client.odp_port, 
            olt: client.olt, 
            pon: client.pon, 
            mac: client.onuMac 
          });
        }
      });
    });
    
    if (clientsToReport.length === 0) {
      alert('No clients found for this report.');
      return;
    }
    
    const headers = ['Name', 'PPPoE', 'Address', 'Phone', 'Status', 'Signal (dBm)', 'ODP ID', 'ODP Port', 'OLT', 'PON', 'MAC Address'];
    let csvContent = "data:text/csv;charset=utf-8," + headers.join(',') + '\n';
    
    clientsToReport.forEach(client => {
      const row = [
        `"${client.name}"`, 
        `"${client.pppoe}"`, 
        `"${client.address}"`, 
        `"${client.phone}"`, 
        `"${client.status}"`, 
        `"${client.signal}"`, 
        `"${client.odpId}"`, 
        `"${client.odpPort}"`, 
        `"${client.olt}"`, 
        `"${client.pon}"`, 
        `"${client.mac}"`
      ];
      csvContent += row.join(',') + '\n';
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${statusFilter.toLowerCase()}_clients_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowReportModal(false);
  };

  const handleLogin = () => {
    const usernameTrimmed = loginUsername.trim().toLowerCase();
    const passwordTrimmed = loginPassword.trim();

    if (usernameTrimmed === 'onkur' && passwordTrimmed === 'onkur00') {
      localStorage.setItem('loggedInUser', 'onkur');
      localStorage.setItem('userRole', 'admin');
      setUserRole('admin');
      setIsLoggedIn(true);
      setLoginError('');
      return;
    }

    // First search in custom users list (where customizable pranto is registered)
    const matchedUser = customUsers.find(
      (u) => u.username.trim().toLowerCase() === usernameTrimmed && u.password === passwordTrimmed
    );

    if (matchedUser) {
      localStorage.setItem('loggedInUser', matchedUser.username);
      localStorage.setItem('userRole', matchedUser.role);
      setUserRole(matchedUser.role);
      setIsLoggedIn(true);
      setLoginError('');
    } else {
      setLoginError('Incorrect Username or Password');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('loggedInUser');
    localStorage.removeItem('userRole');
    setIsLoggedIn(false);
    setUserRole(null);
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }
  };

  const updateHealthDashboard = () => {
    let count = 0;
    allOdpData.forEach(odp => {
      odp.clients.forEach(c => { if (!c.isHidden) count++; });
    });
    setTotalClients(count);
  };

  const updateHeatmap = () => {
    if (!heatLayerRef.current) return;
    const heatPoints: any[] = [];
    allOdpData.forEach(odp => {
      odp.clients.forEach(client => {
        if (client.status === 'ON' && !client.isHidden) {
          const intensity = Math.max(0, Math.min(1, 1 - ((-client.signal - 18) / 12)));
          heatPoints.push([...client.location, intensity]);
        }
      });
    });
    heatLayerRef.current.setLatLngs(heatPoints);
  };

  const performSearch = () => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return;
    
    let foundClient: Client | null = null;
    let foundOdp: ODP | null = null;
    
    for (const odp of allOdpData) {
      for (const client of odp.clients) {
        if (client.name.toLowerCase().includes(term) || client.pppoe.toLowerCase().includes(term)) {
          foundClient = client;
          foundOdp = odp;
          break;
        }
      }
      if (foundClient) break;
    }

    if (foundClient && foundOdp && mapRef.current) {
      if (foundClient.isHidden) {
        const targetOdp = foundOdp;
        const targetClient = foundClient;
        setConfirmModal({
          isOpen: true,
          title: 'Hidden Client',
          message: 'This client is hidden. Do you want to show it?',
          onConfirm: () => {
            toggleClientVisibility(targetOdp.id, targetClient.pppoe);
            setConfirmModal(prev => ({ ...prev, isOpen: false }));
            setTimeout(() => {
              const layer = clientLayersRef.current[targetClient.pppoe];
              if (layer && mapRef.current) {
                mapRef.current.flyTo(layer.marker.getLatLng(), 19);
                setTimeout(() => { layer.marker.openPopup(); }, 1000);
              }
            }, 300);
          }
        });
        return;
      }
      const layer = clientLayersRef.current[foundClient.pppoe];
      if (layer) {
        mapRef.current.flyTo(layer.marker.getLatLng(), 19);
        setTimeout(() => { layer.marker.openPopup(); }, 1000);
      }
    } else {
      // Create a nice transient visual message instead of blocking alert
      const alertDiv = document.createElement('div');
      alertDiv.style.cssText = 'position:fixed; top:20px; left:50%; transform:translateX(-50%); background:#ef4444; color:white; padding:12px 24px; border-radius:8px; z-index:10000; font-weight:bold; box-shadow: 0 4px 6px rgba(0,0,0,0.1); transition: opacity 0.3s;';
      alertDiv.innerText = 'Client not found!';
      document.body.appendChild(alertDiv);
      setTimeout(() => {
        alertDiv.style.opacity = '0';
        setTimeout(() => { alertDiv.remove(); }, 300);
      }, 2000);
    }
  };

  const toggleClientVisibility = (odpId: string, pppoe: string) => {
    if (!hasAccess('add_odp')) return;
    setAllOdpData(prev => {
      const updated = [...prev];
      const odp = updated.find(o => o.id === odpId);
      if (odp) {
        const client = odp.clients.find(c => c.pppoe === pppoe);
        if (client) {
          client.isHidden = !client.isHidden;
          if (client.isHidden) {
            if (clientLayersRef.current[pppoe]) {
              mapRef.current?.removeLayer(clientLayersRef.current[pppoe].marker);
              mapRef.current?.removeLayer(clientLayersRef.current[pppoe].line);
              delete clientLayersRef.current[pppoe];
            }
          } else {
            if (mapRef.current) renderSingleClient(client, odp, mapRef.current);
          }
          // Update ODP popup
          const marker = odpMarkersRef.current[odpId];
          if (marker) {
            marker.setPopupContent(generateOdpPopupContent(odp));
            if (marker.isPopupOpen()) {
              marker.closePopup();
              marker.openPopup();
            }
          }
        }
      }
      return updated;
    });
  };

  const toggleClientStatus = (odpId: string, pppoe: string, newStatus: 'ON' | 'OFF') => {
    if (!hasAccess('add_odp')) return;
    setAllOdpData(prev => {
      return prev.map(o => {
        if (o.id === odpId) {
          const updatedClients = o.clients.map(c => {
            if (c.pppoe === pppoe) {
              return { ...c, status: newStatus };
            }
            return c;
          });
          const updatedOdp = { ...o, clients: updatedClients };
          
          const client = updatedClients.find(c => c.pppoe === pppoe);
          if (client && !client.isHidden && mapRef.current) {
            renderSingleClient(client, updatedOdp, mapRef.current);
          }

          const marker = odpMarkersRef.current[odpId];
          if (marker) {
            setTimeout(() => {
              marker.setPopupContent(generateOdpPopupContent(updatedOdp));
              if (marker.isPopupOpen()) {
                marker.closePopup();
                marker.openPopup();
              }
            }, 10);
          }
          return updatedOdp;
        }
        return o;
      });
    });
  };

  const editOdpId = (odpId: string) => {
    if (!hasAccess('add_odp')) return;
    setOdpModalMode('edit');
    setOdpModalIdInput(odpId);
    setOdpModalOriginalId(odpId);
    setShowOdpModal(true);
  };

  const deleteOdp = (odpId: string) => {
    if (!hasAccess('add_odp')) return;
    setConfirmModal({
      isOpen: true,
      title: 'Delete ODP',
      message: `Are you sure you want to delete ODP ${odpId} and all its clients?`,
      onConfirm: () => {
        const odp = allOdpData.find(o => o.id === odpId);
        if (!odp) return;

        setDeletedItems(prev => [...prev, {
          type: 'odp',
          data: JSON.parse(JSON.stringify(odp)),
          deletedAt: new Date().toISOString()
        }]);

        setAllOdpData(prev => prev.filter(o => o.id !== odpId));
        
        // Cleanup layers
        odp.clients.forEach(c => {
          if (clientLayersRef.current[c.pppoe]) {
            mapRef.current?.removeLayer(clientLayersRef.current[c.pppoe].marker);
            mapRef.current?.removeLayer(clientLayersRef.current[c.pppoe].line);
            delete clientLayersRef.current[c.pppoe];
          }
        });
        
        if (odpMarkersRef.current[odpId]) {
          mapRef.current?.removeLayer(odpMarkersRef.current[odpId]);
          delete odpMarkersRef.current[odpId];
        }
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const deleteClient = (odpId: string, pppoe: string) => {
    if (!hasAccess('add_odp')) return;
    setConfirmModal({
      isOpen: true,
      title: 'Delete Client',
      message: `Are you sure you want to delete client ${pppoe}?`,
      onConfirm: () => {
        const odp = allOdpData.find(o => o.id === odpId);
        if (!odp) return;
        
        const client = odp.clients.find(c => c.pppoe === pppoe);
        if (!client) return;

        setDeletedItems(prev => [...prev, {
          type: 'client',
          data: JSON.parse(JSON.stringify(client)),
          parentOdpId: odpId,
          deletedAt: new Date().toISOString()
        }]);

        setAllOdpData(prev => {
          const updated = [...prev];
          const targetOdp = updated.find(o => o.id === odpId);
          if (targetOdp) {
            targetOdp.clients = targetOdp.clients.filter(c => c.pppoe !== pppoe);
            const marker = odpMarkersRef.current[odpId];
            if (marker) {
              marker.setPopupContent(generateOdpPopupContent(targetOdp));
              if (marker.isPopupOpen()) {
                marker.closePopup();
                marker.openPopup();
              }
            }
          }
          return updated;
        });

        if (clientLayersRef.current[pppoe]) {
          mapRef.current?.removeLayer(clientLayersRef.current[pppoe].marker);
          mapRef.current?.removeLayer(clientLayersRef.current[pppoe].line);
          delete clientLayersRef.current[pppoe];
        }
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const openClientForm = (odpId: string, pppoe: string = '') => {
    if (!hasAccess('add_odp')) {
      alert('আপনার ওডিপি বা ক্লায়েন্ট ডাটা এড/ইডিট করার এক্সেস নেই!');
      return;
    }
    if (pppoe) {
      const odp = allOdpData.find(o => o.id === odpId);
      const client = odp?.clients.find(c => c.pppoe === pppoe);
      if (client) {
        setClientForm({
          odpId,
          pppoe: client.pppoe,
          name: client.name,
          location: client.location.join(', '),
          olt: client.olt || 'OLT-1',
          pon: client.pon || 'PON-1',
          number: client.whatsappNumber,
          mac: client.onuMac,
          address: client.address,
          password: client.password || '',
          isEdit: true,
          originalPppoe: pppoe
        });
      }
    } else {
      setClientForm({
        odpId,
        pppoe: '',
        name: '',
        location: '',
        olt: 'OLT-1',
        pon: 'PON-1',
        number: '',
        mac: '',
        address: '',
        password: '',
        isEdit: false,
        originalPppoe: ''
      });
    }
    setShowClientModal(true);
  };

  useEffect(() => {
    actionsRef.current = {
      openClientForm,
      deleteClient,
      toggleClientVisibility,
      editOdpId,
      deleteOdp,
      toggleClientStatus
    };
  }, [openClientForm, deleteClient, toggleClientVisibility, editOdpId, deleteOdp, toggleClientStatus]);

  const handleOdpModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = odpModalIdInput.trim();
    if (!cleanId) return;

    if (odpModalMode === 'add') {
      if (allOdpData.some(o => o.id === cleanId)) {
        alert("This ODP ID already exists.");
        return;
      }
      if (odpModalTargetCoords && mapRef.current) {
        const newOdpData: ODP = { id: cleanId, location: [odpModalTargetCoords.lat, odpModalTargetCoords.lng], clients: [] };
        setAllOdpData(prev => {
          const updated = [...prev, newOdpData];
          renderOdpAndClients(newOdpData, mapRef.current!);
          return updated;
        });
      }
    } else {
      // Edit mode
      if (cleanId !== odpModalOriginalId) {
        if (allOdpData.some(o => o.id === cleanId)) {
          alert("ODP ID already exists.");
          return;
        }
        setAllOdpData(prev => {
          const updated = [...prev];
          const odp = updated.find(o => o.id === odpModalOriginalId);
          if (odp) {
            odp.id = cleanId;
            const marker = odpMarkersRef.current[odpModalOriginalId];
            if (marker) {
              delete odpMarkersRef.current[odpModalOriginalId];
              odpMarkersRef.current[cleanId] = marker;
              marker.setPopupContent(generateOdpPopupContent(odp));
              if (marker.isPopupOpen()) {
                marker.closePopup();
                marker.openPopup();
              }
            }
          }
          return updated;
        });
      }
    }
    setShowOdpModal(false);
  };

  const handleClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const locArr = clientForm.location.split(',').map(c => parseFloat(c.trim()));
    if (locArr.length !== 2 || isNaN(locArr[0]) || isNaN(locArr[1])) {
      alert("Invalid location format. Use 'lat, lng'.");
      return;
    }

    let pppoeAlreadyExists = false;

    setAllOdpData(prev => {
      const updated = [...prev];
      const odp = updated.find(o => o.id === clientForm.odpId);
      if (odp) {
        if (clientForm.isEdit) {
          const client = odp.clients.find(c => c.pppoe === clientForm.originalPppoe);
          if (client) {
            if (clientForm.originalPppoe !== clientForm.pppoe) {
              const exists = odp.clients.some(c => c.pppoe === clientForm.pppoe);
              if (exists) {
                pppoeAlreadyExists = true;
                return prev;
              }
              if (mapRef.current) {
                const oldLayer = clientLayersRef.current[clientForm.originalPppoe];
                if (oldLayer) {
                  mapRef.current.removeLayer(oldLayer.marker);
                  mapRef.current.removeLayer(oldLayer.line);
                  delete clientLayersRef.current[clientForm.originalPppoe];
                }
              }
              client.pppoe = clientForm.pppoe;
            }
            client.name = clientForm.name;
            client.location = [locArr[0], locArr[1]];
            client.olt = clientForm.olt;
            client.pon = clientForm.pon;
            client.whatsappNumber = clientForm.number;
            client.onuMac = clientForm.mac;
            client.address = clientForm.address;
            client.password = clientForm.password;
            if (mapRef.current) renderSingleClient(client, odp, mapRef.current);
          }
        } else {
          const exists = odp.clients.some(c => c.pppoe === clientForm.pppoe);
          if (exists) {
            pppoeAlreadyExists = true;
            return prev;
          }
          const newClient: Client = {
            odp_port: `P:${odp.clients.length + 1}`,
            name: clientForm.name,
            status: 'ON',
            signal: -20.0,
            location: [locArr[0], locArr[1]],
            pppoe: clientForm.pppoe,
            address: clientForm.address,
            onuMac: clientForm.mac,
            olt: clientForm.olt,
            pon: clientForm.pon,
            whatsappNumber: clientForm.number,
            isHidden: false,
            password: clientForm.password
          };
          odp.clients.push(newClient);
          if (mapRef.current) renderSingleClient(newClient, odp, mapRef.current);
        }
        const marker = odpMarkersRef.current[odp.id];
        if (marker) {
          marker.setPopupContent(generateOdpPopupContent(odp));
          if (marker.isPopupOpen()) {
            marker.closePopup();
            marker.openPopup();
          }
        }
      }
      return updated;
    });

    if (pppoeAlreadyExists) {
      alert("PPPoE already exists in this TJ. Please choose a different one.");
      return;
    }

    setShowClientModal(false);
  };

  const openPathPanel = (layer: L.Polyline) => {
    if (currentlyEditingLayerRef.current && currentlyEditingLayerRef.current !== layer) {
      const prevLayer = currentlyEditingLayerRef.current as any;
      if (prevLayer.editing) {
        prevLayer.editing.disable();
      }
    }

    currentlyEditingLayerRef.current = layer;
    const options = layer.options as any;
    setPathForm({
      title: options.title || 'Untitled path',
      description: options.description || '',
      cableType: options.cableType || '',
      totalCores: options.totalCores || 12,
      usedCores: options.usedCores || 0,
      width: options.weight || 4,
      color: options.color || '#00ffff',
      view: options.view || { lat: 0, lng: 0, zoom: 0 }
    });

    if (hasAccess('draw_polyline') && (layer as any).editing) {
      (layer as any).editing.enable();
    }

    setShowPathPanel(true);
  };

  const closePathPanel = () => {
    const layer = currentlyEditingLayerRef.current as any;
    if (layer && layer.editing) {
      layer.editing.disable();
    }
    setShowPathPanel(false);
    currentlyEditingLayerRef.current = null;
  };

  const handlePathSave = () => {
    const layer = currentlyEditingLayerRef.current as any;
    if (layer) {
      layer.setStyle({ color: pathForm.color, weight: pathForm.width });
      layer.options.title = pathForm.title;
      layer.options.description = pathForm.description;
      layer.options.cableType = pathForm.cableType;
      layer.options.totalCores = pathForm.totalCores;
      layer.options.usedCores = pathForm.usedCores;
      layer.options.view = pathForm.view;
      
      if (layer.getTooltip()) layer.unbindTooltip();
      layer.bindTooltip(`${pathForm.title}<br>Cores: ${pathForm.usedCores}/${pathForm.totalCores}`, { sticky: true });
      
      if (layer.editing) {
        layer.editing.disable();
      }
      
      setShowPathPanel(false);
      currentlyEditingLayerRef.current = null;
      saveToLocalStorage(true);
    }
  };

  const deletePath = () => {
    const layer = currentlyEditingLayerRef.current as any;
    if (layer) {
      const geoJson = layer.toGeoJSON() as any;
      geoJson.properties = { ...pathForm };
      setDeletedItems(prev => [...prev, {
        type: 'path',
        data: geoJson,
        deletedAt: new Date().toISOString()
      }]);
      
      if (layer.editing) {
        layer.editing.disable();
      }
      
      drawnItemsRef.current.removeLayer(layer);
      setShowPathPanel(false);
      currentlyEditingLayerRef.current = null;
    }
  };

  const parsePotentialClientContent = (contentHtml: string) => {
    const getValAfterLabel = (html: string, label: string) => {
      const idx = html.indexOf(label);
      if (idx === -1) return '';
      let valAndRest = html.substring(idx + label.length);
      const brIdx = valAndRest.indexOf('<br>');
      if (brIdx !== -1) {
        valAndRest = valAndRest.substring(0, brIdx);
      }
      return valAndRest.replace(/<[^>]*>/g, '').trim();
    };

    return {
      name: getValAfterLabel(contentHtml, '<b>Name:</b>'),
      phone: getValAfterLabel(contentHtml, '<b>Phone:</b>'),
      notes: getValAfterLabel(contentHtml, '<b>Notes:</b>')
    };
  };

  const bindPotentialClientPopup = (marker: L.Marker, content: string) => {
    (marker.options as any).content = content;
    marker.feature = {
      type: 'Feature',
      properties: {
        content: content
      },
      geometry: {
        type: 'Point',
        coordinates: [marker.getLatLng().lng, marker.getLatLng().lat]
      }
    };

    const popupContent = document.createElement('div');
    popupContent.className = 'potential-client-popup-container';
    popupContent.style.minWidth = '175px';

    const textDiv = document.createElement('div');
    textDiv.innerHTML = content;
    popupContent.appendChild(textDiv);

    const actionsContainer = document.createElement('div');
    actionsContainer.className = 'potential-popup-actions';
    actionsContainer.style.cssText = 'display:flex; gap:6px; margin-top:10px;';

    const editBtn = document.createElement('button');
    editBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; margin-right:4px; vertical-align:middle;"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>Edit`;
    editBtn.className = 'edit-potential-btn';
    editBtn.style.cssText = 'background:#007bff; color:white; border:none; padding:5px 8px; border-radius:4px; cursor:pointer; flex:1; font-weight:bold; font-size:11px; display:inline-flex; align-items:center; justify-content:center; transition: background 0.2s;';
    editBtn.onmouseover = () => { editBtn.style.background = '#0056b3'; };
    editBtn.onmouseout = () => { editBtn.style.background = '#007bff'; };

    editBtn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      
      const parsed = parsePotentialClientContent(content);
      setPotentialForm({
        latlng: `${marker.getLatLng().lat},${marker.getLatLng().lng}`,
        name: parsed.name,
        phone: parsed.phone,
        notes: parsed.notes,
        isEdit: true
      });
      tempMarkerRef.current = marker;
      setShowPotentialModal(true);
      marker.closePopup();
    };

    const delBtn = document.createElement('button');
    delBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; margin-right:4px; vertical-align:middle;"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>Delete`;
    delBtn.className = 'delete-potential-btn';
    delBtn.style.cssText = 'background:#dc3545; color:white; border:none; padding:5px 8px; border-radius:4px; cursor:pointer; flex:1; font-weight:bold; font-size:11px; display:inline-flex; align-items:center; justify-content:center; transition: background 0.2s;';
    delBtn.onmouseover = () => { delBtn.style.background = '#bd2130'; };
    delBtn.onmouseout = () => { delBtn.style.background = '#dc3545'; };

    delBtn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      
      const latlng = marker.getLatLng();
      setDeletedItems(prev => [...prev, {
        type: 'potential',
        data: { latlng, content },
        deletedAt: new Date().toISOString()
      }]);
      potentialClientsLayerRef.current.removeLayer(marker);
      saveToLocalStorage(true);
    };

    actionsContainer.appendChild(editBtn);
    actionsContainer.appendChild(delBtn);
    popupContent.appendChild(actionsContainer);
    marker.bindPopup(popupContent);
  };

  const handlePotentialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const marker = tempMarkerRef.current;
    if (marker) {
      const content = `<b>Potential Client</b><br><b>Name:</b> ${potentialForm.name}<br><b>Phone:</b> ${potentialForm.phone}<br><b>Notes:</b> ${potentialForm.notes}`;
      bindPotentialClientPopup(marker, content);
      marker.openPopup();
    }
    setShowPotentialModal(false);
    tempMarkerRef.current = null;
    saveToLocalStorage(true);
  };

  const restoreItem = (index: number) => {
    const item = deletedItems[index];
    if (!item) return;

    if (item.type === 'client') {
      setAllOdpData(prev => {
        return prev.map(o => {
          if (o.id === item.parentOdpId) {
            // Check if client already exists to prevent duplicate
            if (o.clients.some(c => c.pppoe === item.data.pppoe)) return o;
            const updatedClients = [...o.clients, item.data];
            const updatedOdp = { ...o, clients: updatedClients };
            
            // Re-render map layers
            if (mapRef.current) renderSingleClient(item.data, updatedOdp, mapRef.current);
            const marker = odpMarkersRef.current[o.id];
            if (marker) {
              marker.setPopupContent(generateOdpPopupContent(updatedOdp));
              if (marker.isPopupOpen()) {
                marker.closePopup();
                marker.openPopup();
              }
            }
            return updatedOdp;
          }
          return o;
        });
      });
    } else if (item.type === 'odp') {
      setAllOdpData(prev => [...prev, item.data]);
      if (mapRef.current) renderOdpAndClients(item.data, mapRef.current);
    } else if (item.type === 'path') {
      L.geoJSON(item.data, {
        onEachFeature: (feature, layer: any) => {
          drawnItemsRef.current.addLayer(layer);
          const props = feature.properties;
          layer.options = { ...layer.options, ...props };
          layer.setStyle({ color: props.color, weight: props.width });
          layer.bindTooltip(`${props.title}<br>Cores: ${props.usedCores}/${props.totalCores}`, { sticky: true });
        }
      });
    } else if (item.type === 'potential') {
      const marker = L.marker(item.data.latlng, { icon: POTENTIAL_CLIENT_ICON }).addTo(potentialClientsLayerRef.current);
      bindPotentialClientPopup(marker, item.data.content);
    }

    setDeletedItems(prev => prev.filter((_, i) => i !== index));
    saveToLocalStorage(true);
  };

  const appendToast = (message: string, isError = false) => {
    const alertDiv = document.createElement('div');
    alertDiv.style.cssText = `position:fixed; top:20px; left:50%; transform:translateX(-50%); background:${isError ? '#ef4444' : '#10b981'}; color:white; padding:12px 24px; border-radius:8px; z-index:10000; font-weight:bold; box-shadow: 0 4px 6px rgba(0,0,0,0.1); transition: opacity 0.3s;`;
    alertDiv.innerText = message;
    document.body.appendChild(alertDiv);
    setTimeout(() => {
      alertDiv.style.opacity = '0';
      setTimeout(() => { alertDiv.remove(); }, 300);
    }, 2500);
  };

  const exportBackup = () => {
    try {
      const pathsGeoJSON = drawnItemsRef.current.toGeoJSON() as any;
      pathsGeoJSON.features = pathsGeoJSON.features.map((f: any) => {
        const layer = drawnItemsRef.current.getLayers().find((l: any) => l._leaflet_id === f.id);
        if (layer) f.properties = { ...layer.options };
        return f;
      });
      
      const potentialGeoJSON = potentialClientsLayerRef.current.toGeoJSON() as any;
      potentialGeoJSON.features = potentialGeoJSON.features.map((f: any) => {
        const layer = potentialClientsLayerRef.current.getLayers().find((l: any) => 
          l._leaflet_id === f.id || 
          L.stamp(l) === f.id ||
          (l.getLatLng && l.getLatLng().lat === f.geometry.coordinates[1] && l.getLatLng().lng === f.geometry.coordinates[0])
        ) as any;
        if (layer) {
          f.properties = {
            content: layer.options.content || (layer.options as any).content || ''
          };
        }
        return f;
      });

      const state = {
        odpData: allOdpData,
        paths: pathsGeoJSON,
        potential: potentialGeoJSON,
        deletedItems
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `isp_network_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      appendToast('Backup JSON file downloaded successfully!');
    } catch (e) {
      console.error('Backup download failed:', e);
      appendToast('Failed to generate backup file!', true);
    }
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    const uTrimmed = newUsername.trim().toLowerCase();
    const pTrimmed = newPassword.trim();

    if (!uTrimmed || !pTrimmed) {
      setUserManagementError('Username and password are required!');
      return;
    }

    if (uTrimmed === 'onkur') {
      setUserManagementError('This username is reserved!');
      return;
    }

    const isDuplicate = customUsers.some(
      (u) => u.username.toLowerCase() === uTrimmed && u.id !== editingUserId
    );
    if (isDuplicate) {
      setUserManagementError('This username is already in use!');
      return;
    }

    if (editingUserId) {
      // Edit mode
      const updated = customUsers.map((u) => {
        if (u.id === editingUserId) {
          return {
            ...u,
            username: uTrimmed,
            password: pTrimmed,
            role: newRole,
            allowedTools: newRole === 'admin' ? AVAILABLE_TOOLS.map(t => t.id) : selectedTools,
          };
        }
        return u;
      });

      setCustomUsers(updated);
      localStorage.setItem('customUsers', JSON.stringify(updated));
      appendToast(`User "${uTrimmed}" has been successfully updated!`);

      const loggedInUser = localStorage.getItem('loggedInUser') || '';
      const oldUser = customUsers.find(u => u.id === editingUserId);
      if (oldUser && loggedInUser.toLowerCase() === oldUser.username.toLowerCase()) {
        localStorage.setItem('loggedInUser', uTrimmed);
        localStorage.setItem('userRole', newRole);
        setUserRole(newRole);
      }

      setEditingUserId(null);
    } else {
      // Create mode
      const newUser: UserAccess = {
        id: Date.now().toString(),
        username: uTrimmed,
        password: pTrimmed,
        role: newRole,
        allowedTools: newRole === 'admin' ? AVAILABLE_TOOLS.map(t => t.id) : selectedTools,
        createdAt: new Date().toLocaleString()
      };

      const updated = [...customUsers, newUser];
      setCustomUsers(updated);
      localStorage.setItem('customUsers', JSON.stringify(updated));
      appendToast(`User "${uTrimmed}" successfully created!`);
    }

    // Reset Form
    setNewUsername('');
    setNewPassword('');
    setNewRole('view');
    setSelectedTools(['login_check', 'support_tickets']);
    setUserManagementError('');
  };

  const handleDeleteUser = (id: string, username: string) => {
    const updated = customUsers.filter((u) => u.id !== id);
    setCustomUsers(updated);
    localStorage.setItem('customUsers', JSON.stringify(updated));
    appendToast(`User "${username}" has been deleted!`);

    if (editingUserId === id) {
      setEditingUserId(null);
      setNewUsername('');
      setNewPassword('');
      setNewRole('view');
      setSelectedTools(['login_check', 'support_tickets']);
    }
  };

  const importBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = event.target.files?.[0];
    if (!file) return;

    fileReader.onload = async (e) => {
      try {
        const parsedState = JSON.parse(e.target?.result as string);
        if (!parsedState || (!parsedState.odpData && !parsedState.paths)) {
          throw new Error('Invalid backup file structure.');
        }

        localStorage.setItem('mapState', JSON.stringify(parsedState));

        try {
          await fetch('/api/state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsedState)
          });
        } catch (serverErr) {
          console.warn('Backup state uploaded to browser cache, server database is offline:', serverErr);
        }

        appendToast('Backup imported successfully! Reloading...');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (err) {
        console.error('Error importing backup JSON:', err);
        appendToast('Invalid backup file format!', true);
      }
    };
    fileReader.readAsText(file);
  };

  const saveToLocalStorage = async (quiet = false) => {
    setAutosaveStatus('saving');
    const pathsGeoJSON = drawnItemsRef.current.toGeoJSON() as any;
    pathsGeoJSON.features = pathsGeoJSON.features.map((f: any) => {
      const layer = drawnItemsRef.current.getLayers().find((l: any) => l._leaflet_id === f.id);
      if (layer) f.properties = { ...layer.options };
      return f;
    });
    
    const potentialGeoJSON = potentialClientsLayerRef.current.toGeoJSON() as any;
    potentialGeoJSON.features = potentialGeoJSON.features.map((f: any) => {
      const layer = potentialClientsLayerRef.current.getLayers().find((l: any) => 
        l._leaflet_id === f.id || 
        L.stamp(l) === f.id ||
        (l.getLatLng && l.getLatLng().lat === f.geometry.coordinates[1] && l.getLatLng().lng === f.geometry.coordinates[0])
      ) as any;
      if (layer) {
        f.properties = {
          content: layer.options.content || (layer.options as any).content || ''
        };
      }
      return f;
    });

    const state = {
      odpData: allOdpData,
      paths: pathsGeoJSON,
      potential: potentialGeoJSON,
      deletedItems
    };

    // 1. Back up to local storage
    localStorage.setItem('mapState', JSON.stringify(state));

    // 2. Persist to Express backend
    try {
      const response = await fetch('/api/state', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(state)
      });
      if (response.ok) {
        setAutosaveStatus('idle');
        setLastSavedTime(new Date().toLocaleTimeString('en-US', { hour12: true, hour: 'numeric', minute: '2-digit', second: '2-digit' }));
        if (!quiet) {
          appendToast('System state saved to database successfully!');
        }
      } else {
        throw new Error('Save status not OK');
      }
    } catch (e) {
      console.error('Server save failed, saved to browser cache:', e);
      setAutosaveStatus('error');
      if (!quiet) {
        appendToast('State saved to browser cache (server offline)', true);
      }
    }
  };

  // --- Auto-Save Effect ---
  useEffect(() => {
    if (isLoadedRef.current) {
      setAutosaveStatus('saving');
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      autoSaveTimeoutRef.current = setTimeout(() => {
        saveToLocalStorage(true);
      }, 1000); // 1s quiet save delay
      return () => {
        if (autoSaveTimeoutRef.current) {
          clearTimeout(autoSaveTimeoutRef.current);
        }
      };
    }
  }, [allOdpData, deletedItems]);

  const loadFromLocalStorage = async (map: L.Map) => {
    let state: any = null;

    // 1. Fetch from server
    try {
      const response = await fetch('/api/state');
      if (response.ok) {
        state = await response.json();
        localStorage.setItem('mapState', JSON.stringify(state));
      } else {
        console.warn('No state found in database. Trying browser local cache...');
      }
    } catch (e) {
      console.error('Failed to communicate with state database server:', e);
    }

    // 2. Local fallback
    if (!state) {
      const saved = localStorage.getItem('mapState');
      if (saved) {
        try {
          state = JSON.parse(saved);
        } catch (e) {
          console.error('Failed parsing offline backup map state:', e);
        }
      }
    }

    if (!state) {
      console.log('No loaded state fallback available.');
      isLoadedRef.current = true;
      return;
    }

    try {
      // Clear initial pre-populated map ODP markers and client layers to prevent duplicate graphics
      Object.keys(clientLayersRef.current).forEach(pppoe => {
        const layers = clientLayersRef.current[pppoe];
        if (layers) {
          map.removeLayer(layers.marker);
          map.removeLayer(layers.line);
        }
      });
      clientLayersRef.current = {};

      Object.keys(odpMarkersRef.current).forEach(id => {
        const marker = odpMarkersRef.current[id];
        if (marker) {
          map.removeLayer(marker);
        }
      });
      odpMarkersRef.current = {};

      drawnItemsRef.current.clearLayers();
      potentialClientsLayerRef.current.clearLayers();

      // Render the loaded ODP content
      if (state.odpData && Array.isArray(state.odpData)) {
        setAllOdpData(state.odpData);
        state.odpData.forEach((odp: ODP) => {
          renderOdpAndClients(odp, map);
        });
      } else {
        setAllOdpData(state.odpData || []);
      }
      
      setDeletedItems(state.deletedItems || []);
      
      if (state.paths) {
        L.geoJSON(state.paths, {
          onEachFeature: (feature, layer: any) => {
            drawnItemsRef.current.addLayer(layer);
            const props = feature.properties || {};
            layer.options = { ...layer.options, ...props };
            layer.setStyle({ color: props.color || '#3388ff', weight: props.width || 3 });
            layer.bindTooltip(`${props.title || 'Path'}<br>Cores: ${props.usedCores || 0}/${props.totalCores || 12}`, { sticky: true });
          }
        });
      }

      if (state.potential) {
        L.geoJSON(state.potential, {
          pointToLayer: (feature, latlng) => {
            const marker = L.marker(latlng, { icon: POTENTIAL_CLIENT_ICON });
            const content = feature.properties?.content || '<b>Potential Client</b><br><i>Legacy point / No details</i>';
            bindPotentialClientPopup(marker, content);
            return marker;
          }
        }).eachLayer(l => potentialClientsLayerRef.current.addLayer(l));
      }
    } catch (e) {
      console.error('Map rendering state load failed:', e);
    } finally {
      isLoadedRef.current = true;
    }
  };

  // --- UI Handlers ---
  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    document.body.classList.toggle('dark-theme');
    if (mapRef.current) {
      mapRef.current.eachLayer(l => {
        if (l instanceof L.TileLayer) mapRef.current?.removeLayer(l);
      });
      const streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 20 });
      const streetsDark = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 20 });
      if (!isDarkMode) {
        streetsDark.addTo(mapRef.current);
        setCurrentBaseLayer('streets-dark');
      } else {
        streets.addTo(mapRef.current);
        setCurrentBaseLayer('streets');
      }
    }
  };

  if (!isLoggedIn) {
    return (
      <div id="login-overlay">
        <LoginBackgroundCanvas />
        <div className="login-card">
          <div className="flex flex-col items-center mb-6">
            <div className="w-16 h-16 bg-blue-600/10 border border-blue-500/30 rounded-full flex items-center justify-center text-blue-400 mb-3 shadow-[0_0_15px_rgba(9,132,227,0.2)]">
              <Shield size={32} className="animate-pulse" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white mb-1">Network Base Map</h2>
          </div>

          <div className="space-y-4 text-left">
            <div>
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Username" 
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                  className="login-input-field"
                />
              </div>
            </div>

            <div>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="••••••••" 
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                  className="login-input-field pr-12"
                />
                <button 
                  type="button" 
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-white transition-colors focus:outline-none"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px', marginTop: '3px' }}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button 
              onClick={handleLogin} 
              className="login-submit-btn w-full mt-2 py-3 px-4 rounded-full font-bold transition-all duration-300 flex items-center justify-center gap-2"
            >
              <Shield size={16} /> LOGIN
            </button>
          </div>

          {loginError && (
            <div className="error-box mt-3 text-sm text-red-400 bg-red-950/20 border border-red-500/30 rounded-lg p-2.5 flex items-center justify-center gap-2">
              <span>⚠️</span>
              <span className="font-medium text-xs">{loginError}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden">
      <div ref={mapContainerRef} id="map" className="w-full h-full" />

      {/* Search Bar */}
      <div 
        id="search-container"
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
      >
        <input 
          type="text" 
          id="searchInput" 
          placeholder="Search Client..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && performSearch()}
        />
        <button id="searchButton" onClick={performSearch}>
          <Search size={14} strokeWidth={3} />
        </button>
      </div>

      {/* Context Menu Placeholder */}
      <div id="context-menu" className="custom-context-menu" />

      {/* Control Panel (Hamburger) */}
      <div 
        className="absolute top-5 left-5 z-[2000]"
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
      >
        <button 
          className="w-10 h-10 bg-white rounded shadow-md flex items-center justify-center hover:bg-gray-100 transition-colors"
          onClick={() => setShowControlPanel(!showControlPanel)}
        >
          <span className="text-xl">☰</span>
        </button>
        {showControlPanel && (
          <div className="absolute top-12 left-0 w-64 bg-white rounded shadow-lg py-2 border border-gray-200 dark:bg-[#3e4749] dark:border-[#7f8c8d]">
            {hasAccess('add_odp') && (
              <button className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-gray-100 dark:text-white dark:hover:bg-[#636e72]" onClick={() => { 
                setShowControlPanel(false); 
                if (mapRef.current) {
                  // @ts-ignore
                  const markerDraw = new L.Draw.Marker(mapRef.current, { icon: ODP_ICON });
                  markerDraw.enable();
                  // @ts-ignore
                  mapRef.current._activeOdpDraw = markerDraw;
                }
              }}>
                <Plus size={16} /> Add ODP
              </button>
            )}
            {hasAccess('potential_client') && (
              <button className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-gray-100 dark:text-white dark:hover:bg-[#636e72]" onClick={() => { setShowControlPanel(false); placingPotentialClientRef.current = true; document.body.classList.add('crosshair-cursor'); }}>
                <User size={16} /> Potential Client
              </button>
            )}
            {hasAccess('toggle_heatmap') && (
              <button className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-gray-100 dark:text-white dark:hover:bg-[#636e72]" onClick={() => { setShowControlPanel(false); if (mapRef.current && heatLayerRef.current) { if (mapRef.current.hasLayer(heatLayerRef.current)) mapRef.current.removeLayer(heatLayerRef.current); else { heatLayerRef.current.addTo(mapRef.current); updateHeatmap(); } } }}>
                <Thermometer size={16} /> Toggle Heatmap
              </button>
            )}
            {hasAccess('backup_import') && (
              <div className="relative w-full">
                <input 
                  type="file" 
                  accept=".json" 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                  onChange={(e) => { setShowControlPanel(false); importBackup(e); }} 
                />
                <button className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-gray-100 dark:text-white dark:hover:bg-[#636e72] pointer-events-none">
                  <Upload size={16} /> Import Backup File
                </button>
              </div>
            )}

            {hasAccess('draw_polyline') && (
              <button className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-gray-100 dark:text-white dark:hover:bg-[#636e72]" onClick={() => { 
                setShowControlPanel(false); 
                if (mapRef.current) { 
                  // @ts-ignore
                  new L.Draw.Polyline(mapRef.current, { shapeOptions: { color: '#00ffff', weight: 4 } }).enable(); 
                } 
              }}>
                <Edit3 size={16} /> Draw Polyline
              </button>
            )}

            {hasAccess('view_reports') && (
              <button className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-gray-100 dark:text-white dark:hover:bg-[#636e72]" onClick={() => { setShowControlPanel(false); setShowReportModal(true); }}>
                <FileText size={16} /> Reports
              </button>
            )}

            <button className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-gray-100 dark:text-white dark:hover:bg-[#636e72]" onClick={() => { setShowControlPanel(false); toggleDarkMode(); }}>
              <Moon size={16} /> Toggle Dark Mode
            </button>

            {hasAccess('recycle_bin') && (
              <button className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-gray-100 dark:text-white dark:hover:bg-[#636e72]" onClick={() => { setShowControlPanel(false); setShowTrashModal(true); }}>
                <Trash2 size={16} /> Recycle Bin
              </button>
            )}

            {hasAccess('backup_export') && (
              <button className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-gray-100 dark:text-white dark:hover:bg-[#636e72]" onClick={() => { setShowControlPanel(false); exportBackup(); }}>
                <Download size={16} /> Export Backup File
              </button>
            )}

            {userRole === 'admin' && (
              <button 
                className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-indigo-50 text-indigo-600 dark:text-indigo-400 dark:hover:bg-[#4d575c] font-medium" 
                onClick={() => { setShowControlPanel(false); setShowUserManagementModal(true); }}
              >
                <Shield size={16} /> User Access Control
              </button>
            )}

            <button className="flex items-center gap-3 w-full px-4 py-2 text-sm hover:bg-gray-100 text-red-500 dark:hover:bg-[#636e72]" onClick={handleLogout}>
              <LogOut size={16} /> Logout
            </button>
          </div>
        )}
      </div>

      {/* Floating Layer Switcher in bottom right */}
      <div 
        className="absolute bottom-10 right-4 z-[1000] flex flex-col items-end"
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
      >
        {/* Layer selector popup */}
        {showBaseLayers && (
          <div className="mb-3 bg-white dark:bg-[#3e4749] rounded-xl shadow-[0_4px_25px_rgba(0,0,0,0.15)] border border-gray-200 dark:border-[#7f8c8d] p-3 w-64 transition-all duration-300">
            <div className="flex items-center justify-between px-1 pb-2 mb-2 border-b border-gray-150 dark:border-gray-700">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-300 font-mono tracking-wider uppercase">Map Layers</span>
              <button 
                onClick={() => setShowBaseLayers(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-white text-base font-bold w-5 h-5 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                ×
              </button>
            </div>
            
            <div className="flex flex-col gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-200">
              {/* Satellite Button */}
              <button 
                type="button"
                onClick={() => {
                  if (mapRef.current) {
                    mapRef.current.eachLayer(l => { if (l instanceof L.TileLayer) mapRef.current?.removeLayer(l); });
                    L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',{ maxZoom: 20, subdomains:['mt0','mt1','mt2','mt3'] }).addTo(mapRef.current);
                    setCurrentBaseLayer('satellite');
                  }
                  setShowBaseLayers(false);
                }}
                className={`flex items-center justify-between w-full px-3 py-2 rounded-lg text-left transition-all ${
                  currentBaseLayer === 'satellite' 
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 font-semibold' 
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <span>🛰️ Satellite</span>
                {currentBaseLayer === 'satellite' && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 dark:bg-blue-400"></span>}
              </button>

              {/* Hybrid Button */}
              <button 
                type="button"
                onClick={() => {
                  if (mapRef.current) {
                    mapRef.current.eachLayer(l => { if (l instanceof L.TileLayer) mapRef.current?.removeLayer(l); });
                    L.tileLayer('https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',{ maxZoom: 20, subdomains:['mt0','mt1','mt2','mt3'] }).addTo(mapRef.current);
                    setCurrentBaseLayer('hybrid');
                  }
                  setShowBaseLayers(false);
                }}
                className={`flex items-center justify-between w-full px-3 py-2 rounded-lg text-left transition-all ${
                  currentBaseLayer === 'hybrid' 
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 font-semibold' 
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <span>🍀 Hybrid</span>
                {currentBaseLayer === 'hybrid' && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 dark:bg-blue-400"></span>}
              </button>

              {/* Streets Dark Button */}
              <button 
                type="button"
                onClick={() => {
                  if (mapRef.current) {
                    mapRef.current.eachLayer(l => { if (l instanceof L.TileLayer) mapRef.current?.removeLayer(l); });
                    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 20 }).addTo(mapRef.current);
                    setCurrentBaseLayer('streets-dark');
                  }
                  setShowBaseLayers(false);
                }}
                className={`flex items-center justify-between w-full px-3 py-2 rounded-lg text-left transition-all ${
                  currentBaseLayer === 'streets-dark' 
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 font-semibold' 
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <span>🌃 Streets Dark</span>
                {currentBaseLayer === 'streets-dark' && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 dark:bg-blue-400"></span>}
              </button>

              {/* Streets Button */}
              <button 
                type="button"
                onClick={() => {
                  if (mapRef.current) {
                    mapRef.current.eachLayer(l => { if (l instanceof L.TileLayer) mapRef.current?.removeLayer(l); });
                    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 20 }).addTo(mapRef.current);
                    setCurrentBaseLayer('streets');
                  }
                  setShowBaseLayers(false);
                }}
                className={`flex items-center justify-between w-full px-3 py-2 rounded-lg text-left transition-all ${
                  currentBaseLayer === 'streets' 
                    ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 font-semibold' 
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                <span>🗺️ Streets</span>
                {currentBaseLayer === 'streets' && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 dark:bg-blue-400"></span>}
              </button>
            </div>
          </div>
        )}
        
        {/* Floating circular button */}
        <button 
          onClick={() => setShowBaseLayers(!showBaseLayers)}
          className={`w-12 h-12 rounded-full shadow-[0_4px_15px_rgba(0,0,0,0.15)] flex items-center justify-center transition-all duration-300 border ${
            showBaseLayers 
              ? 'bg-blue-500 border-blue-600 text-white scale-110 shadow-[0_0_15px_rgba(9,132,227,0.4)]' 
              : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50 dark:bg-[#3e4749] dark:border-[#7f8c8d] dark:text-white dark:hover:bg-gray-800'
          }`}
        >
          <Layers size={20} />
        </button>
      </div>

      {/* Modals */}
      {showClientModal && (
        <div className="modal-overlay flex">
          <div className="modal-content">
            <button className="modal-close-btn" onClick={() => setShowClientModal(false)}>×</button>
            <h3>{clientForm.isEdit ? 'Edit Client' : 'Add New Client'}</h3>
            <form onSubmit={handleClientSubmit} className="generic-form">
              <label>Name <span className="text-red-500">*</span></label>
              <input type="text" value={clientForm.name} onChange={e => setClientForm({...clientForm, name: e.target.value})} required />
              <div className="flex gap-4">
                <div className="flex-1">
                  <label>PPPoE / User ID <span className="text-red-500">*</span></label>
                  <input type="text" value={clientForm.pppoe} onChange={e => setClientForm({...clientForm, pppoe: e.target.value})} required />
                </div>
                <div className="flex-1">
                  <label>Password</label>
                  <input type="text" value={clientForm.password} onChange={e => setClientForm({...clientForm, password: e.target.value})} />
                </div>
              </div>
              <label>Location (Lat, Lng) <span className="text-red-500">*</span></label>
              <input type="text" placeholder="e.g., 24.305, 91.719" value={clientForm.location} onChange={e => setClientForm({...clientForm, location: e.target.value})} required />
              <div className="flex gap-4">
                <div className="flex-1">
                  <label>OLT</label>
                  <select value={clientForm.olt} onChange={e => setClientForm({...clientForm, olt: e.target.value})}>
                    {Array.from({length: 60}, (_, i) => `OLT-${i+1}`).map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div className="flex-1">
                  <label>PON</label>
                  <select value={clientForm.pon} onChange={e => setClientForm({...clientForm, pon: e.target.value})}>
                    {Array.from({length: 60}, (_, i) => `PON-${i+1}`).map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <label>Phone</label>
              <input type="text" value={clientForm.number} onChange={e => setClientForm({...clientForm, number: e.target.value})} />
              <label>MAC Address <span className="text-red-500">*</span></label>
              <input type="text" value={clientForm.mac} onChange={e => setClientForm({...clientForm, mac: e.target.value})} required />
              <label>Address</label>
              <input type="text" value={clientForm.address} onChange={e => setClientForm({...clientForm, address: e.target.value})} />
              <button type="submit">Submit</button>
            </form>
          </div>
        </div>
      )}

      {showPotentialModal && (
        <div className="modal-overlay flex">
          <div className="modal-content">
            <button className="modal-close-btn" onClick={() => { setShowPotentialModal(false); if (!potentialForm.isEdit && tempMarkerRef.current) potentialClientsLayerRef.current.removeLayer(tempMarkerRef.current); tempMarkerRef.current = null; }}>×</button>
            <h3>Potential Client Information</h3>
            <form onSubmit={handlePotentialSubmit} className="generic-form">
              <label>Name</label>
              <input type="text" value={potentialForm.name} onChange={e => setPotentialForm({...potentialForm, name: e.target.value})} />
              <label>Phone</label>
              <input type="text" value={potentialForm.phone} onChange={e => setPotentialForm({...potentialForm, phone: e.target.value})} />
              <label>Notes</label>
              <textarea rows={3} value={potentialForm.notes} onChange={e => setPotentialForm({...potentialForm, notes: e.target.value})} />
              <button type="submit">Save Information</button>
            </form>
          </div>
        </div>
      )}

      {showTrashModal && (
        <div className="modal-overlay flex">
          <div className="modal-content max-w-2xl">
            <button className="modal-close-btn" onClick={() => setShowTrashModal(false)}>×</button>
            <h3 className="mb-2">Recycle Bin</h3>
            
            {/* Category Tabs with counters */}
            <div className="flex border-b border-gray-200 dark:border-gray-700 mb-4 overflow-x-auto scrollbar-thin">
              <button 
                className={`py-2 px-3 font-semibold text-xs md:text-sm border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${activeTrashTab === 'all' ? 'border-blue-500 text-blue-500 dark:text-blue-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                onClick={() => setActiveTrashTab('all')}
              >
                <Trash2 size={14} /> Everything ({deletedItems.length})
              </button>
              <button 
                className={`py-2 px-3 font-semibold text-xs md:text-sm border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${activeTrashTab === 'odp' ? 'border-orange-500 text-orange-500 dark:text-orange-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                onClick={() => setActiveTrashTab('odp')}
              >
                <Layers size={14} /> ODPs ({deletedItems.filter(i => i.type === 'odp').length})
              </button>
              <button 
                className={`py-2 px-3 font-semibold text-xs md:text-sm border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${activeTrashTab === 'client' ? 'border-green-500 text-green-500 dark:text-green-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                onClick={() => setActiveTrashTab('client')}
              >
                <User size={14} /> Clients ({deletedItems.filter(i => i.type === 'client').length})
              </button>
              <button 
                className={`py-2 px-3 font-semibold text-xs md:text-sm border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${activeTrashTab === 'path' ? 'border-sky-500 text-sky-500 dark:text-sky-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                onClick={() => setActiveTrashTab('path')}
              >
                <MapIcon size={14} /> Fiber Lines ({deletedItems.filter(i => i.type === 'path').length})
              </button>
              <button 
                className={`py-2 px-3 font-semibold text-xs md:text-sm border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${activeTrashTab === 'potential' ? 'border-purple-500 text-purple-500 dark:text-purple-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                onClick={() => setActiveTrashTab('potential')}
              >
                <FileText size={14} /> Potentials ({deletedItems.filter(i => i.type === 'potential').length})
              </button>
            </div>

            <div className="mb-4">
              <input 
                type="text" 
                placeholder={
                  activeTrashTab === 'all' ? "Search all deleted items..." : 
                  activeTrashTab === 'odp' ? "Search deleted ODPs..." :
                  activeTrashTab === 'client' ? "Search deleted clients..." :
                  activeTrashTab === 'path' ? "Search deleted lines..." : "Search deleted potential clients..."
                } 
                className="w-full p-2 border border-gray-300 rounded dark:bg-[#2d3436] dark:border-gray-600 dark:text-white"
                value={trashSearch}
                onChange={e => setTrashSearch(e.target.value)}
              />
            </div>

            <div className="max-h-[400px] overflow-y-auto pr-1">
              {deletedItems.length === 0 ? (
                <p className="text-center text-gray-500 py-6">No deleted items.</p>
              ) : (
                (() => {
                  const filtered = deletedItems
                    .map((item, originalIndex) => ({ ...item, originalIndex }))
                    .filter(item => {
                      if (activeTrashTab !== 'all' && item.type !== activeTrashTab) {
                        return false;
                      }
                      
                      const term = trashSearch.toLowerCase();
                      if (!term) return true;
                      
                      if (item.type === 'client') {
                        return item.data.name.toLowerCase().includes(term) || 
                               item.data.pppoe.toLowerCase().includes(term) ||
                               (item.parentOdpId && item.parentOdpId.toLowerCase().includes(term));
                      }
                      if (item.type === 'odp') return item.data.id.toLowerCase().includes(term);
                      if (item.type === 'path') return item.data.properties.title.toLowerCase().includes(term);
                      if (item.type === 'potential') {
                        const text = item.data.content || item.data.popupContent || 'potential';
                        return text.toLowerCase().includes(term);
                      }
                      return true;
                    });

                  if (filtered.length === 0) {
                    return <p className="text-center text-gray-400 dark:text-gray-500 py-6">No items match your criteria.</p>;
                  }

                  return filtered.map((item) => (
                    <div key={item.originalIndex} className="flex items-center justify-between p-3 border-b border-gray-100 dark:border-gray-700">
                      <div className="flex flex-col text-sm">
                        <div className="font-bold text-gray-800 dark:text-gray-200">
                          {item.type === 'client' && `👤 ${item.data.name} (${item.data.pppoe})`}
                          {item.type === 'odp' && `📦 ODP ${item.data.id}`}
                          {item.type === 'path' && `📏 Line: ${item.data.properties.title}`}
                          {item.type === 'potential' && (
                            <div className="flex flex-col">
                              <span>👥 Potential Client</span>
                              {item.data.content && (
                                <span className="block text-xs text-gray-500 dark:text-gray-400 font-normal mt-1" dangerouslySetInnerHTML={{ __html: item.data.content }} />
                              )}
                            </div>
                          )}
                        </div>
                        <small className="text-gray-400 mt-1">Deleted: {new Date(item.deletedAt).toLocaleString()}</small>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs transition-colors" onClick={() => restoreItem(item.originalIndex)}>Restore</button>
                        <button className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs transition-colors" onClick={() => {
                          setDeletedItems(prev => {
                            const updated = prev.filter((_, i) => i !== item.originalIndex);
                            setTimeout(() => {
                              saveToLocalStorage(true);
                            }, 50);
                            return updated;
                          });
                        }}>Delete</button>
                      </div>
                    </div>
                  ));
                })()
              )}
            </div>
          </div>
        </div>
      )}

      {showReportModal && (
        <div className="modal-overlay flex">
          <div className="modal-content text-center">
            <button className="modal-close-btn" onClick={() => setShowReportModal(false)}>×</button>
            <h3>Download Report</h3>
            <div className="flex flex-col gap-2 mt-4">
              <button className="bg-blue-500 text-white p-2 rounded" onClick={() => generateCSVReport('ON')}>Online Clients</button>
              <button className="bg-blue-500 text-white p-2 rounded" onClick={() => generateCSVReport('OFF')}>Offline Clients</button>
              <button className="bg-blue-500 text-white p-2 rounded" onClick={() => generateCSVReport('ALL')}>All Clients</button>
            </div>
          </div>
        </div>
      )}

      {showHistoryModal && (
        <div className="modal-overlay flex">
          <div className="modal-content">
            <button className="modal-close-btn" onClick={() => setShowHistoryModal(false)}>×</button>
            <h3>Downtime History</h3>
            <table className="history-table mt-4">
              <thead>
                <tr><th>Event</th><th>Timestamp</th><th>Duration</th></tr>
              </thead>
              <tbody>
                <tr><td>Offline</td><td>2025-07-30 10:15:21 AM</td><td rowSpan={2}>45 min</td></tr>
                <tr><td>Online</td><td>2025-07-30 11:00:55 AM</td></tr>
              </tbody>
            </table>
            <p className="demo-notice mt-4 text-center text-red-500 font-bold">This is a demonstration. Historical data is not being saved.</p>
          </div>
        </div>
      )}

      {showTicketModal && (
        <div className="modal-overlay flex">
          <div className="modal-content">
            <button className="modal-close-btn" onClick={() => setShowTicketModal(false)}>×</button>
            <h3>Create New Ticket</h3>
            <form className="generic-form mt-4" onSubmit={(e) => { e.preventDefault(); alert('DEMO: Ticket has been submitted successfully!'); setShowTicketModal(false); }}>
              <label>Problem Category</label>
              <select className="p-2 border rounded"><option>No Connection</option><option>Slow Speed</option><option>Frequent Disconnection</option><option>Other</option></select>
              <label>Priority</label>
              <select className="p-2 border rounded"><option>Low</option><option selected>Medium</option><option>High</option></select>
              <label>Description</label>
              <textarea className="p-2 border rounded" rows={4}></textarea>
              <button type="submit" className="bg-green-600 text-white p-2 rounded">Submit Ticket</button>
            </form>
            <p className="demo-notice mt-4 text-center text-red-500 font-bold">This is a demonstration. Ticket data will not be submitted.</p>
          </div>
        </div>
      )}

      {showOdpModal && (
        <div className="modal-overlay flex">
          <div className="modal-content">
            <button className="modal-close-btn" onClick={() => setShowOdpModal(false)}>×</button>
            <h3>{odpModalMode === 'add' ? 'Add New ODP' : 'Edit ODP ID'}</h3>
            <form className="generic-form mt-4" onSubmit={handleOdpModalSubmit}>
              <label>ODP ID / Name</label>
              <input 
                type="text" 
                className="p-2 border rounded" 
                placeholder="e.g. ODP-01" 
                value={odpModalIdInput} 
                onChange={e => setOdpModalIdInput(e.target.value)} 
                required 
                autoFocus
              />
              {odpModalMode === 'add' && odpModalTargetCoords && (
                <div className="text-xs text-gray-500 mt-2 font-semibold">
                  Location: {typeof odpModalTargetCoords.lat === 'number' ? odpModalTargetCoords.lat.toFixed(6) : ''}, {typeof odpModalTargetCoords.lng === 'number' ? odpModalTargetCoords.lng.toFixed(6) : ''}
                </div>
              )}
              <button type="submit" className="bg-green-600 text-white p-2 rounded mt-4">
                {odpModalMode === 'add' ? 'Add ODP' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Path Edit Panel */}
      <div id="path-edit-panel" className={showPathPanel ? 'show' : ''}>
        <div className="panel-header">
          <h3>Edit Path</h3>
          <div className="flex gap-2">
            <button onClick={handlePathSave} title="Save Changes">✔️</button>
            <button onClick={deletePath} title="Delete Path"><Trash2 size={20} /></button>
            <button onClick={closePathPanel} title="Close"><X size={20} /></button>
          </div>
        </div>
        <div className="panel-body">
          <label>Title</label>
          <input type="text" value={pathForm.title} onChange={e => setPathForm({...pathForm, title: e.target.value})} />
          <label>Description</label>
          <textarea rows={3} value={pathForm.description} onChange={e => setPathForm({...pathForm, description: e.target.value})} />
          <h4 className="panel-section-title">Cable Properties</h4>
          <div className="panel-section">
            <label>Cable Type</label>
            <input type="text" value={pathForm.cableType} onChange={e => setPathForm({...pathForm, cableType: e.target.value})} />
            <div className="flex gap-2">
              <div className="flex-1">
                <label>Total Cores</label>
                <input type="number" value={pathForm.totalCores} onChange={e => setPathForm({...pathForm, totalCores: parseInt(e.target.value)})} />
              </div>
              <div className="flex-1">
                <label>Used Cores</label>
                <input type="number" value={pathForm.usedCores} onChange={e => setPathForm({...pathForm, usedCores: parseInt(e.target.value)})} />
              </div>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <div className="flex-1">
              <label>Width</label>
              <select value={pathForm.width} onChange={e => setPathForm({...pathForm, width: parseInt(e.target.value)})}>
                {[1, 2, 4, 6, 8, 10].map(w => <option key={w} value={w}>{w} px</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label>Color</label>
              <input type="color" className="h-9" value={pathForm.color} onChange={e => setPathForm({...pathForm, color: e.target.value})} />
            </div>
          </div>
          <button 
            className="panel-section-title w-full text-left mt-4" 
            onClick={() => setShowMorePathSettings(!showMorePathSettings)}
          >
            More settings {showMorePathSettings ? '▼' : '▶'}
          </button>
          {showMorePathSettings && (
            <div className="panel-section mt-2">
              <h5 className="text-sm font-bold mb-2">Camera view</h5>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-[10px]">Latitude</label>
                  <input type="text" value={pathForm.view && typeof pathForm.view.lat === 'number' ? pathForm.view.lat.toFixed(6) : '0.000000'} readOnly className="text-xs" />
                </div>
                <div className="flex-1">
                  <label className="text-[10px]">Longitude</label>
                  <input type="text" value={pathForm.view && typeof pathForm.view.lng === 'number' ? pathForm.view.lng.toFixed(6) : '0.000000'} readOnly className="text-xs" />
                </div>
              </div>
              <label className="text-[10px] mt-2">Zoom Level</label>
              <input type="text" value={pathForm.view?.zoom ?? 0} readOnly className="text-xs" />
              <button 
                className="panel-button mt-3" 
                onClick={() => {
                  if (mapRef.current) {
                    const center = mapRef.current.getCenter();
                    const zoom = mapRef.current.getZoom();
                    setPathForm(prev => ({
                      ...prev,
                      view: { lat: center.lat, lng: center.lng, zoom }
                    }));
                  }
                }}
              >
                Capture this view
              </button>
            </div>
          )}
        </div>
      </div>

      {confirmModal.isOpen && (
        <div className="modal-overlay flex" style={{ zIndex: 11000 }}>
          <div className="modal-content text-center max-w-sm">
            <h3 className="font-bold text-lg mb-2">{confirmModal.title}</h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">{confirmModal.message}</p>
            <div className="flex justify-center gap-4">
              <button 
                type="button"
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold rounded cursor-pointer"
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
              >
                Cancel
              </button>
              <button 
                type="button"
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded cursor-pointer"
                onClick={confirmModal.onConfirm}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {showUserManagementModal && (
        <div className="modal-overlay flex" style={{ zIndex: 10000 }}>
          <div className="modal-content max-w-3xl w-full mx-4 overflow-y-auto max-h-[92vh] rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6 bg-white dark:bg-[#1a1f20] relative">
            <button 
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800/60 rounded-full transition-all duration-150 cursor-pointer" 
              onClick={() => {
                setShowUserManagementModal(false);
                setEditingUserId(null);
                setNewUsername('');
                setNewPassword('');
                setNewRole('view');
                setSelectedTools(['login_check', 'support_tickets']);
                setUserManagementError('');
              }}
            >
              <X size={18} />
            </button>
            


            {/* Error banner */}
            {userManagementError && (
              <div className="mb-4 p-3 bg-rose-50 text-rose-600 text-xs rounded-xl border border-rose-100 dark:bg-rose-950/20 dark:border-rose-900/30 dark:text-rose-400 font-medium flex items-center gap-2">
                <span>⚠️ {userManagementError}</span>
              </div>
            )}

            {/* Form to create / edit user */}
            <form onSubmit={handleAddUser} className="mb-6 pb-6 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-[#1f2526]/44 p-4 rounded-xl border border-gray-200/50 dark:border-[#3a4445]/30">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Lock size={12} /> {editingUserId ? 'Edit Account Credentials' : 'Add New Security Account'}
                </h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                {/* Username */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Username</label>
                  <input 
                    type="text" 
                    placeholder="e.g. jamil"
                    className="w-full text-xs p-2.5 border rounded-lg dark:bg-[#252c2d] border-gray-200 dark:border-[#3a4445] dark:text-white focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    required
                  />
                </div>
                
                {/* Password */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Password</label>
                  <input 
                    type="text" 
                    placeholder="e.g. secure_pass"
                    className="w-full text-xs p-2.5 border rounded-lg dark:bg-[#252c2d] border-gray-200 dark:border-[#3a4445] dark:text-white focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>

                {/* Role / Custom Segmented Control */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Role / Privilege</label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg h-9">
                    <button
                      type="button"
                      onClick={() => setNewRole('view')}
                      className={`flex items-center justify-center text-xs font-semibold rounded-md transition-all cursor-pointer ${
                        newRole === 'view'
                          ? 'bg-white text-gray-900 shadow-sm dark:bg-[#252c2d] dark:text-white'
                          : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                      }`}
                    >
                      Viewer
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewRole('admin')}
                      className={`flex items-center justify-center text-xs font-semibold rounded-md transition-all cursor-pointer ${
                        newRole === 'admin'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                      }`}
                    >
                      Admin
                    </button>
                  </div>
                </div>
              </div>

              {/* Conditional Tool Access Picker */}
              {newRole === 'view' && (
                <div className="mb-5 p-4 bg-white rounded-xl border border-gray-200/80 dark:bg-[#1a1e1f] dark:border-[#333d3e]/80 transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-bold text-gray-700 dark:text-gray-200">
                      Feature Permissions
                    </p>
                    <span className="text-[10px] bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 px-2 py-0.5 rounded font-mono font-medium">
                      {selectedTools.length} / {AVAILABLE_TOOLS.length} Active
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mb-4 font-normal leading-relaxed">
                    Custom toggle features authorized for this specific user stream. Any unchecked application assets will be strictly hidden inside their control panel.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[280px] overflow-y-auto pr-1">
                    {AVAILABLE_TOOLS.map((tool) => {
                      const isChecked = selectedTools.includes(tool.id);
                      let toolIcon = <Shield size={14} />;
                      let colorClass = 'bg-gray-100 text-gray-500 dark:bg-gray-800';
                      
                      if (tool.id === 'add_odp') {
                        toolIcon = <Plus size={14} />;
                        colorClass = 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400';
                      } else if (tool.id === 'potential_client') {
                        toolIcon = <User size={14} />;
                        colorClass = 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400';
                      } else if (tool.id === 'draw_polyline') {
                        toolIcon = <Edit3 size={14} />;
                        colorClass = 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400';
                      } else if (tool.id === 'toggle_heatmap') {
                        toolIcon = <Thermometer size={14} />;
                        colorClass = 'bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400';
                      } else if (tool.id === 'backup_import') {
                        toolIcon = <Upload size={14} />;
                        colorClass = 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400';
                      } else if (tool.id === 'backup_export') {
                        toolIcon = <Download size={14} />;
                        colorClass = 'bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400';
                      } else if (tool.id === 'view_reports') {
                        toolIcon = <FileText size={14} />;
                        colorClass = 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400';
                      } else if (tool.id === 'recycle_bin') {
                        toolIcon = <Trash2 size={14} />;
                        colorClass = 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400';
                      } else if (tool.id === 'login_check') {
                        toolIcon = <Globe size={14} />;
                        colorClass = 'bg-lime-50 text-lime-600 dark:bg-lime-950/40 dark:text-lime-400';
                      } else if (tool.id === 'view_history') {
                        toolIcon = <History size={14} />;
                        colorClass = 'bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400';
                      } else if (tool.id === 'support_tickets') {
                        toolIcon = <Mail size={14} />;
                        colorClass = 'bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400';
                      }

                      return (
                        <div 
                          key={tool.id} 
                          onClick={() => {
                            if (isChecked) {
                              setSelectedTools(selectedTools.filter(id => id !== tool.id));
                            } else {
                              setSelectedTools([...selectedTools, tool.id]);
                            }
                          }}
                          className={`flex items-start justify-between p-2.5 rounded-lg border cursor-pointer select-none transition-all duration-150 ${
                            isChecked 
                              ? 'bg-indigo-50/30 border-indigo-500/80 ring-1 ring-indigo-500/20 dark:bg-indigo-950/10 dark:border-indigo-500/60' 
                              : 'bg-white border-gray-150 hover:bg-gray-50 hover:border-gray-300 dark:bg-[#202728] dark:border-[#353f40] dark:hover:bg-[#283031] dark:hover:border-[#465355]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 text-left">
                            <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${colorClass}`}>
                              {toolIcon}
                            </div>
                            <div className="leading-snug">
                              <span className="block text-[11px] font-semibold text-gray-800 dark:text-gray-100">
                                {tool.label}
                              </span>
                              <span className="block text-[9px] text-gray-400 dark:text-gray-400/70 mt-0.5 leading-normal">
                                {tool.desc}
                              </span>
                            </div>
                          </div>
                          
                          <div className="flex items-center shrink-0 ml-2 mt-0.5">
                            {isChecked ? (
                              <div className="w-4 h-4 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-sm transition-all scale-110">
                                <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M20 6 9 17l-5-5" />
                                </svg>
                              </div>
                            ) : (
                              <div className="w-3.5 h-3.5 border border-gray-300 rounded-full dark:border-gray-600 hover:border-gray-400" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button 
                  type="submit" 
                  className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/10"
                >
                  {editingUserId ? (
                    <>
                      <Save size={14} /> Update Credentials
                    </>
                  ) : (
                    <>
                      <Plus size={14} /> Create Account
                    </>
                  )}
                </button>
                {editingUserId && (
                  <button 
                    type="button" 
                    onClick={() => {
                      setEditingUserId(null);
                      setNewUsername('');
                      setNewPassword('');
                      setNewRole('view');
                      setSelectedTools(['login_check', 'support_tickets']);
                      setUserManagementError('');
                    }}
                    className="w-full md:w-auto bg-gray-200 hover:bg-gray-350 text-gray-750 dark:bg-[#32393a] dark:hover:bg-[#434c4e] dark:text-gray-250 font-semibold text-xs py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            {/* List and access permissions overview */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                  <User size={12} className="text-indigo-500" /> Active System Registry
                </h4>
                <span className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">
                  {customUsers.length + 1} registered accounts
                </span>
              </div>
              
              <div className="overflow-x-auto border border-gray-100 dark:border-gray-800/80 rounded-xl shadow-sm">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-[#1a2021] text-gray-500 dark:text-gray-400">
                      <th className="p-3 font-semibold uppercase tracking-wider text-[10px]">Username</th>
                      <th className="p-3 font-semibold uppercase tracking-wider text-[10px]">Password</th>
                      <th className="p-3 font-semibold uppercase tracking-wider text-[10px]">Privilege</th>
                      <th className="p-3 font-semibold uppercase tracking-wider text-[10px] hidden sm:table-cell">Created At</th>
                      <th className="p-3 font-semibold uppercase tracking-wider text-[10px] text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {/* Default Admin User */}
                    <tr className="bg-amber-50/15 dark:bg-amber-950/5">
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-800 dark:text-gray-200">onkur</span>
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-[#6366f1]/10 text-[#6366f1] select-none uppercase">
                            Primary Host
                          </span>
                        </div>
                      </td>
                      <td className="p-3 font-mono text-gray-500 dark:text-gray-400">onkur00</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400 text-[9px] rounded-md font-bold uppercase border border-red-100/50 dark:border-red-950/20">
                           SYSTEM ADMIN
                        </span>
                      </td>
                      <td className="p-3 text-gray-400 dark:text-gray-500 italic text-[10px] hidden sm:table-cell">Factory default</td>
                      <td className="p-3 text-center text-gray-400 dark:text-gray-500 italic text-[10px] select-none">Permanent</td>
                    </tr>

                    {/* Custom Users & Customizable Defaults */}
                    {customUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/10 transition-colors">
                        <td className="p-3">
                          <span className="font-semibold text-gray-800 dark:text-gray-150 block">{u.username}</span>
                          {u.role === 'view' && (
                            <div className="flex flex-wrap gap-1 mt-1.5 max-w-[280px]">
                              {(u.allowedTools || []).map((tId) => {
                                const matchedTool = AVAILABLE_TOOLS.find(t => t.id === tId);
                                return matchedTool ? (
                                  <span key={tId} className="px-1.5 py-0.5 bg-gray-50 text-gray-600 dark:bg-[#1a2021]/60 dark:text-gray-350 text-[9px] rounded-md border border-gray-100 dark:border-gray-800/40">
                                    {matchedTool.label.split('(')[0].trim()}
                                  </span>
                                ) : null;
                              })}
                              {(u.allowedTools || []).length === 0 && (
                                <span className="text-[9px] text-red-500 font-medium">No permissions configured</span>
                              )}
                            </div>
                          )}
                          {u.role === 'admin' && (
                            <span className="text-[9px] text-[#6366f1] font-semibold block mt-1.5 flex items-center gap-1">
                              <Shield size={10} /> Full Administrative Root Access
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-mono text-gray-650 dark:text-gray-300">{u.password}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 text-[9px] rounded-md font-bold uppercase border ${
                            u.role === 'admin' 
                              ? 'bg-purple-50 text-purple-700 border-purple-100/50 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-900/10' 
                              : 'bg-slate-50 text-slate-700 border-slate-100 dark:bg-slate-800/40 dark:text-slate-400 dark:border-slate-850'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="p-3 text-gray-400 dark:text-gray-500 text-[10px] hidden sm:table-cell">{u.createdAt}</td>
                        <td className="p-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button 
                              type="button"
                              onClick={() => {
                                setEditingUserId(u.id);
                                setNewUsername(u.username);
                                setNewPassword(u.password);
                                setNewRole(u.role);
                                setSelectedTools(u.allowedTools || []);
                                setUserManagementError('');
                              }}
                              className="p-1.5 text-indigo-500 hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded duration-150 cursor-pointer"
                              title="Edit User"
                            >
                              <Edit3 size={12} />
                            </button>
                            <button 
                              type="button"
                              onClick={() => handleDeleteUser(u.id, u.username)}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 rounded duration-150 cursor-pointer"
                              title="Delete User"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {customUsers.length === 0 && (
                  <p className="text-center text-xs text-gray-400 dark:text-gray-500 py-6 italic bg-gray-50/10">
                    No custom accounts registered to stream memory bank.
                  </p>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {inlineBrowserUrl && (
        <div 
          className="inline-browser-window"
          style={{
            position: 'fixed',
            left: `${browserPos.x}px`,
            top: `${browserPos.y}px`,
            width: '330px',
            height: '410px',
            zIndex: 999999,
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.25), 0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #e1e8ed',
            overflow: 'hidden',
            fontFamily: 'sans-serif'
          }}
        >
          {/* Header */}
          <div 
            className="inline-browser-header"
            onMouseDown={(e) => {
              setIsBrowserDragging(true);
              browserDragStart.current = { x: e.clientX - browserPos.x, y: e.clientY - browserPos.y };
            }}
            style={{
              padding: '8px 12px',
              backgroundColor: '#f1f5f9',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'move',
              userSelect: 'none'
            }}
          >
            {/* macOS Window dots */}
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <div 
                onClick={() => setInlineBrowserUrl(null)}
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: '#ef4444',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title="Close Portal"
              />
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#f59e0b' }} />
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#10b981' }} />
            </div>

            {/* Header Title & Credentials with elegant copy icons */}
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center', fontSize: '10px' }}>
              {/* User ID Badge */}
              <div 
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '3px', 
                  backgroundColor: '#e2e8f0', 
                  padding: '1.5px 5px', 
                  borderRadius: '4px',
                  color: '#334155',
                  fontWeight: '600'
                }}
              >
                <span>👤</span>
                <span style={{ maxWidth: '50px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {inlineBrowserPppoe || 'User'}
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(inlineBrowserPppoe).catch(() => {});
                    setCopiedUser(true);
                    setTimeout(() => setCopiedUser(false), 1500);
                  }}
                  style={{
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    padding: '1px',
                    display: 'flex',
                    alignItems: 'center',
                    color: copiedUser ? '#10b981' : '#64748b',
                    transition: 'color 0.2s'
                  }}
                  title="Copy User ID"
                >
                  {copiedUser ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                  )}
                </button>
              </div>

              {/* Password Badge */}
              <div 
                style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  gap: '3px', 
                  backgroundColor: '#fef3c7', 
                  padding: '1.5px 5px', 
                  borderRadius: '4px',
                  color: '#92400e',
                  fontWeight: '600'
                }}
              >
                <span>🔑</span>
                <span style={{ maxWidth: '50px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {inlineBrowserPassword || 'Pass'}
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(inlineBrowserPassword).catch(() => {});
                    setCopiedPass(true);
                    setTimeout(() => setCopiedPass(false), 1500);
                  }}
                  style={{
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    padding: '1px',
                    display: 'flex',
                    alignItems: 'center',
                    color: copiedPass ? '#10b981' : '#b45309',
                    transition: 'color 0.2s'
                  }}
                  title="Copy Password"
                >
                  {copiedPass ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Header Actions */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {/* Force Iframe Reload */}
              <button 
                onClick={() => {
                  const currentUrl = inlineBrowserUrl;
                  setInlineBrowserUrl(null);
                  setTimeout(() => setInlineBrowserUrl(currentUrl), 50);
                }} 
                style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px', display: 'flex' }}
                title="Reload"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
              </button>
              {/* Escape hatch back to traditional window popups */}
              <a 
                href={inlineBrowserPppoe && inlineBrowserPassword 
                  ? `https://sreemangal.sscuit.com/user_module/?username=${encodeURIComponent(inlineBrowserPppoe)}&password=${encodeURIComponent(inlineBrowserPassword)}` 
                  : (inlineBrowserUrl || '#')} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ display: 'flex', padding: '2px' }}
                title="Open in new Tab"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg>
              </a>
              {/* Close/Remove Browser Window (X button) */}
              <button 
                onClick={() => setInlineBrowserUrl(null)}
                style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '2px', display: 'flex' }}
                title="Close Browser"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
          </div>

          {/* Web Frame viewport */}
          <div style={{ flex: 1, position: 'relative', backgroundColor: '#ffffff' }}>
            <iframe 
              src={inlineBrowserUrl} 
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#ffffff'
              }}
              title="SSC Billing Portal"
              sandbox="allow-forms allow-modals allow-popups allow-presentation allow-same-origin allow-scripts allow-top-navigation-by-user-activation"
            />
          </div>
        </div>
      )}
    </div>
  );
}
