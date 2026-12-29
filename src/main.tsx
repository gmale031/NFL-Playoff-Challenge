import React from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider,createTheme,CssBaseline } from '@mui/material';
import App from './App';
import './style.css';
const theme=createTheme({palette:{mode:'light',primary:{main:'#123b59'},secondary:{main:'#d0ed76'},background:{default:'#f1f3f5',paper:'#fff'},text:{primary:'#142636',secondary:'#647181'}},typography:{fontFamily:'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',button:{textTransform:'none',fontWeight:700},h4:{fontWeight:800,letterSpacing:'-.04em'},h5:{fontWeight:800,letterSpacing:'-.025em'},h6:{fontWeight:750,letterSpacing:'-.025em'}},shape:{borderRadius:12},components:{MuiButton:{defaultProps:{disableElevation:true}},MuiPaper:{styleOverrides:{root:{backgroundImage:'none'}}},MuiTableCell:{styleOverrides:{head:{fontWeight:700,color:'#667585',fontSize:12},root:{borderBottom:'1px solid #e8edf0'}}},MuiOutlinedInput:{styleOverrides:{root:{borderRadius:9}}}}});
createRoot(document.getElementById('root')!).render(<React.StrictMode><ThemeProvider theme={theme}><CssBaseline/><App/></ThemeProvider></React.StrictMode>);
