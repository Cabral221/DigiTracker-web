import { useState } from 'react'; // Crucial : l'import de useState
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom'; // Pour l'historique et l'édition
import {
  List, ListItem, ListItemText, ListItemIcon, Divider,
  Typography, ListItemButton, Badge, Box, Button, IconButton, Tooltip, Stack,
  Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import HistoryIcon from '@mui/icons-material/History';
import EditIcon from '@mui/icons-material/Edit';
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus';
import { makeStyles } from 'tss-react/mui';
import { devicesActions } from '../store';

const useStyles = makeStyles()((theme) => ({
  list: { height: '100%', width: '100%', overflow: 'auto' },
  header: { padding: theme.spacing(2), backgroundColor: theme.palette.background.default },
  lineBadge: {
    '& .MuiBadge-badge': {
      right: -10, top: 13,
      border: `2px solid ${theme.palette.background.paper}`,
      padding: '0 4px'
    }
  }
}));

const DeviceList = ({ devices = [], groups: externalGroups }) => {
  const { classes } = useStyles();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // --- ÉTATS POUR LES ACTIONS ---
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [confirmEngine, setConfirmEngine] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // --- LOGIQUE COMMANDE MOTEUR ---
  const handleEngineClick = (e, device) => {
    e.stopPropagation();
    setSelectedDevice(device);
    setConfirmEngine(true);
  };

  const sendEngineCommand = async (type) => {
    console.log("Envoi commande moteur", type, "pour", selectedDevice);
    const command = {
      deviceId: selectedDevice.id,
      type: type,
      attributes: {}
    };
    try {
      const response = await fetch('/api/commands/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(command),
      });
      if (response.ok) {
        setConfirmEngine(false);
      }
    } catch (error) {
      console.error("Erreur commande moteur", error);
    }
  };

  // --- LOGIQUE SUPPRESSION ---
  const handleDeleteClick = (e, device) => {
    e.stopPropagation();
    setSelectedDevice(device);
    setConfirmDelete(true);
  };

  const confirmRemoval = async () => {
    try {
      const response = await fetch(`/api/devices/${selectedDevice.id}`, { method: 'DELETE' });
      if (response.ok) {
        dispatch(devicesActions.remove(selectedDevice.id));
        setConfirmDelete(false);
      }
    } catch (error) {
      console.error("Erreur suppression", error);
    }
  };

  // --- LOGIQUE FILTRES & GROUPES ---
  const internalGroups = useSelector((state) => state.groups.items || {});
  const groups = externalGroups || internalGroups;
  const groupsArray = Object.values(groups).filter(g => g.name !== "WayTracker");
  const personalDevices = devices.filter(d => !d.groupId || d.groupId === 0);

  const handleLineClick = (groupId) => {
    dispatch(devicesActions.setFilter({ groups: [groupId] }));
    const lineDevices = devices.filter(d => d.groupId === groupId);
    if (lineDevices.length > 0) dispatch(devicesActions.selectId(lineDevices[0].id));
  };

  if (groupsArray.length === 0 && personalDevices.length === 0) {
    return <Typography sx={{ p: 2 }}>Aucune ligne disponible...</Typography>;
  }

  return (
    <div className={classes.list}>
      <div className={classes.header}>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#d2b019ff' }}>
            {groupsArray.length > 0 ? "🇸🇳 Nos Lignes" : "🇸🇳 Mes Appareils"}
          </Typography>
          <Button size="small" onClick={() => dispatch(devicesActions.setFilter({ groups: [] }))}>Voir tout</Button>
        </Box>
      </div>
      <Divider />

      <List>
        {/* Rendu des Groupes (Lignes de bus) */}
        {groupsArray.map((group) => {
          const busInLine = devices.filter(d => d.groupId === group.id);
          const activeCount = busInLine.filter(d => d.status === 'online').length;
          return (
            <ListItem key={group.id} disablePadding divider>
              <ListItemButton onClick={() => handleLineClick(group.id)} sx={{ py: 2 }}>
                <ListItemIcon>
                  <Badge badgeContent={activeCount} color="secondary" className={classes.lineBadge}>
                    <DirectionsBusIcon fontSize="large" color="primary" />
                  </Badge>
                </ListItemIcon>
                <ListItemText
                  primary={<Typography sx={{ fontWeight: 500 }}>{group.name}</Typography>}
                  secondary={`${busInLine.length} bus affectés`}
                />
              </ListItemButton>
            </ListItem>
          );
        })}

        {/* Rendu des Appareils Personnels (Avec Boutons) */}
        {personalDevices.map((device) => (
          <ListItem key={device.id} disablePadding divider
            secondaryAction={
              <Stack direction="row" spacing={0.5}>
                <Tooltip title="Moteur"><IconButton size="small" color="warning" onClick={(e) => handleEngineClick(e, device)}><PowerSettingsNewIcon fontSize="small" /></IconButton></Tooltip>
                <Tooltip title="Historique"><IconButton size="small" color="info" onClick={() => navigate(`/replay?deviceId=${device.id}`)}><HistoryIcon fontSize="small" /></IconButton></Tooltip>
                <Tooltip title="Modifier"><IconButton size="small" onClick={() => navigate(`settings/device/${device.id}`)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                <Tooltip title="Supprimer"><IconButton size="small" color="error" onClick={(e) => handleDeleteClick(e, device)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
              </Stack>
            }>
            <ListItemButton
              onClick={() => dispatch(devicesActions.selectId(device.id))}
              sx={{ py: 2, pr: 14 }}
            >
              <ListItemIcon>
                <DirectionsBusIcon fontSize="large" color={device.status === 'online' ? "success" : "disabled"}/>
              </ListItemIcon>
              <ListItemText
                primary={<Typography sx={{ fontWeight: 500 }}>{device.name}</Typography>}
                secondary={device.status === 'online' ? 'Connecté' : 'Hors ligne'}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      {/* --- MODALES DE CONFIRMATION --- */}
      <Dialog open={confirmEngine} onClose={() => setConfirmEngine(false)}>
        <DialogTitle>Moteur : {selectedDevice?.name}</DialogTitle>
        <DialogContent><Typography>Couper le moteur immobilisera le véhicule.</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmEngine(false)}>Annuler</Button>
          <Button color="error" variant="contained" onClick={() => sendEngineCommand('engineStop')}>Couper</Button>
          <Button color="success" variant="contained" onClick={() => sendEngineCommand('engineResume')}>Rétablir</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)}>
        <DialogTitle>Supprimer {selectedDevice?.name} ?</DialogTitle>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)}>Annuler</Button>
          <Button color="error" onClick={confirmRemoval}>Confirmer</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default DeviceList;
