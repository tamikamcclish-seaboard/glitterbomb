import { Box } from "@mui/material"
import type { ReactNode } from "react"
import NavBar from "./NavBar"
import Sidebar from "./Sidebar"

const TOPBAR_HEIGHT = 56

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ display: "flex" }}>
      <NavBar />
      <Sidebar />
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          mt: `${TOPBAR_HEIGHT}px`,
          minHeight: `calc(100vh - ${TOPBAR_HEIGHT}px)`,
          minWidth: 0,
        }}
      >
        {children}
      </Box>
    </Box>
  )
}
