package uz.mygram.tools;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Mygram tools: a small text statistics screen.
 *
 * This is the only screen of the fork that lives outside org.telegram, so the
 * upstream code stays untouched. It counts characters, words and lines while
 * the user types, and copies the result to the clipboard.
 */
public class TextToolsActivity extends Activity {

    private EditText input;
    private TextView stats;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        final float density = getResources().getDisplayMetrics().density;
        final int pad = (int) (16 * density);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(pad, pad, pad, pad);

        TextView title = new TextView(this);
        title.setText("Text tools");
        title.setTextSize(20);
        root.addView(title, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        input = new EditText(this);
        input.setHint("Paste or type text");
        input.setGravity(Gravity.TOP | Gravity.START);
        input.setInputType(InputType.TYPE_CLASS_TEXT
                | InputType.TYPE_TEXT_FLAG_MULTI_LINE
                | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        LinearLayout.LayoutParams inputParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f);
        inputParams.topMargin = pad / 2;
        root.addView(input, inputParams);

        stats = new TextView(this);
        stats.setTextSize(15);
        stats.setPadding(0, pad / 2, 0, pad / 2);
        root.addView(stats, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        Button copy = new Button(this);
        copy.setText("Copy result");
        copy.setOnClickListener(v -> copyStats());
        root.addView(copy, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        input.addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {
            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {
            }

            @Override
            public void afterTextChanged(Editable s) {
                updateStats(s.toString());
            }
        });

        setContentView(root);
        updateStats("");
    }

    private void updateStats(String text) {
        int characters = text.codePointCount(0, text.length());
        int noSpaces = 0;
        int words = 0;
        boolean inWord = false;
        for (int i = 0; i < text.length(); ) {
            int cp = text.codePointAt(i);
            i += Character.charCount(cp);
            if (!Character.isWhitespace(cp)) {
                noSpaces++;
                if (!inWord) {
                    words++;
                    inWord = true;
                }
            } else {
                inWord = false;
            }
        }
        int lines = text.isEmpty() ? 0 : text.split("\n", -1).length;
        int paragraphs = 0;
        for (String part : text.split("\n\n+")) {
            if (!part.trim().isEmpty()) {
                paragraphs++;
            }
        }
        stats.setText("Characters: " + characters
                + "\nWithout spaces: " + noSpaces
                + "\nWords: " + words
                + "\nLines: " + lines
                + "\nParagraphs: " + paragraphs);
    }

    private void copyStats() {
        ClipboardManager clipboard =
                (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        if (clipboard == null) {
            return;
        }
        clipboard.setPrimaryClip(ClipData.newPlainText("Mygram text stats", stats.getText()));
        Toast.makeText(this, "Copied", Toast.LENGTH_SHORT).show();
    }
}
