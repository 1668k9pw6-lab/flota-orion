package com.flotaorion.baseaurora;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.Menu;
import android.view.MenuItem;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/** Contenedor WebView de BASE AURORA. El servidor se configura dentro de la app. */
public class MainActivity extends Activity {

    private static final String KEY_URL = "server_url";
    private static final int FILE_CHOOSER = 1001;

    private WebView web;
    private SharedPreferences prefs;
    private ValueCallback<Uri[]> filePathCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("base_aurora", Context.MODE_PRIVATE);
        String url = prefs.getString(KEY_URL, "");
        if (url.trim().isEmpty()) mostrarConfiguracion("");
        else mostrarWeb(url);
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private TextView texto(String s, int size, String color, int pad) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(Color.parseColor(color));
        t.setPadding(0, dp(pad), 0, dp(pad));
        t.setGravity(Gravity.CENTER_HORIZONTAL);
        return t;
    }

    private void mostrarConfiguracion(String valor) {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.parseColor("#050B1A"));
        root.setPadding(dp(24), dp(16), dp(24), dp(16));

        root.addView(texto("BASE AURORA", 22, "#FFD43B", 10));
        root.addView(texto("FLOTA ORION · SECTOR 7", 10, "#8FA6CC", 2));
        root.addView(texto("Conecta con el servidor de tu base. Debe estar en la misma Wi-Fi o usar un enlace público.",
                11, "#E8F0FF", 26));

        final EditText campo = new EditText(this);
        campo.setHint("http://192.168.1.10:4719/");
        campo.setText(valor);
        campo.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        campo.setSingleLine(true);
        campo.setTextColor(Color.parseColor("#E8F0FF"));
        campo.setBackgroundColor(Color.parseColor("#0B162E"));
        campo.setPadding(dp(10), dp(9), dp(10), dp(9));
        root.addView(campo, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        root.addView(texto("Ejemplo: http://IP_DEL_PC:4719/\nSi usas token, añádelo: ?token=TU_TOKEN",
                10, "#8FA6CC", 16));

        Button btn = new Button(this);
        btn.setText("CONECTAR");
        btn.setTextColor(Color.parseColor("#160D00"));
        btn.setBackgroundColor(Color.parseColor("#FFB020"));
        btn.setOnClickListener(v -> {
            String url = normalizarUrl(campo.getText().toString());
            if (url.isEmpty()) {
                Toast.makeText(this, "Escribe la dirección del servidor", Toast.LENGTH_SHORT).show();
                return;
            }
            prefs.edit().putString(KEY_URL, url).apply();
            mostrarWeb(url);
        });
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bp.topMargin = 22;
        root.addView(btn, bp);

        setContentView(root);
    }

    private String normalizarUrl(String s) {
        String r = s == null ? "" : s.trim();
        if (r.isEmpty()) return "";
        if (!r.matches("(?i)^https?://.*")) r = "http://" + r;
        return r;
    }

    private void mostrarWeb(String url) {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#050B1A"));

        web = new WebView(this);
        web.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT, 1));

        WebSettings st = web.getSettings();
        st.setJavaScriptEnabled(true);
        st.setDomStorageEnabled(true);
        st.setDatabaseEnabled(true);
        st.setAllowFileAccess(true);
        st.setUseWideViewPort(true);
        st.setLoadWithOverviewMode(false);
        st.setBuiltInZoomControls(false);
        st.setDisplayZoomControls(false);
        st.setMediaPlaybackRequiresUserGesture(false);
        st.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        CookieManager.getInstance().setAcceptCookie(true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                // Google y el proveedor de SMS necesitan abrirse en el navegador:
                // dentro del WebView Google bloquea el acceso ("disallowed_useragent").
                if (url.startsWith("https://accounts.google.com") || url.startsWith("https://accounts.youtube.com")
                        || url.contains("recaptcha") || url.startsWith("intent:")) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
                    return true;
                }
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    view.loadUrl(url);
                    return true;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) { }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, int code, String desc, String failingUrl) {
                Toast.makeText(MainActivity.this, "No pude cargar la base: " + desc, Toast.LENGTH_LONG).show();
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = cb;
                try {
                    startActivityForResult(params.createIntent(), FILE_CHOOSER);
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }
        });

        root.addView(web);
        setContentView(root);
        web.loadUrl(url);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != FILE_CHOOSER || filePathCallback == null) return;

        Uri[] resultados = null;
        if (resultCode == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int n = data.getClipData().getItemCount();
                resultados = new Uri[n];
                for (int i = 0; i < n; i++) resultados[i] = data.getClipData().getItemAt(i).getUri();
            } else if (data.getData() != null) {
                resultados = new Uri[]{data.getData()};
            }
        }
        filePathCallback.onReceiveValue(resultados);
        filePathCallback = null;
    }

    @Override
    public boolean onCreateOptionsMenu(Menu menu) {
        menu.add(0, 1, 0, "Cambiar servidor");
        menu.add(0, 2, 1, "Recargar");
        menu.add(0, 3, 2, "Salir");
        return true;
    }

    @Override
    public boolean onOptionsItemSelected(MenuItem item) {
        int id = item.getItemId();
        if (id == 1) {
            mostrarConfiguracion(prefs.getString(KEY_URL, ""));
            return true;
        }
        if (id == 2) {
            if (web != null) web.reload();
            return true;
        }
        if (id == 3) {
            finish();
            return true;
        }
        return super.onOptionsItemSelected(item);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
