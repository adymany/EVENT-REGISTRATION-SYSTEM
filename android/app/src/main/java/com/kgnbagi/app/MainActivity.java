package com.kgnbagi.app;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.codetrixstudio.capacitor.GoogleAuth.GoogleAuth;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        registerPlugin(GoogleAuth.class);
    }

    /**
     * When the app goes to background, start the SyncService
     * so Firestore can finish syncing any pending offline writes.
     */
    @Override
    public void onPause() {
        super.onPause();
        try {
            Intent syncIntent = new Intent(this, SyncService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(syncIntent);
            } else {
                startService(syncIntent);
            }
        } catch (Exception e) {
            // Silently fail — sync will happen on next app open
            e.printStackTrace();
        }
    }

    /**
     * When the app comes back, stop the background sync service.
     */
    @Override
    public void onResume() {
        super.onResume();
        try {
            Intent syncIntent = new Intent(this, SyncService.class);
            stopService(syncIntent);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
