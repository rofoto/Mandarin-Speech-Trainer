package com.mandarinflash.speech;

import android.content.Context;
import com.alphacephei.vosk.Decoder;
import com.alphacephei.vosk.LibVosk;
import com.alphacephei.vosk.Model;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;

@CapacitorPlugin(name = "SpeechRecognition")
public class VoskPlugin extends Plugin {
  private Model model;
  private boolean modelLoaded = false;

  public void loadModel() throws Exception {
    if (modelLoaded) return;

    File modelDir = getContext().getDir("vosk-model", Context.MODE_PRIVATE);
    File modelFile = new File(modelDir, "model");

    if (!modelFile.exists() || !modelFile.listFiles().length > 0) {
      extractModelFromAssets(modelDir);
    }

    model = new Model(modelFile.getAbsolutePath());
    modelLoaded = true;
  }

  private void extractModelFromAssets(File modelDir) throws Exception {
    getContext().getAssets().list("vosk-model");
    // Extract from bundled assets to app data directory
    // This is a simplified extraction - in production you'd copy each file from assets
    InputStream is = getContext().getAssets().open("vosk-model-small-cn-0.22.zip");
    OutputStream os = new FileOutputStream(new File(modelDir, "model.zip"));
    byte[] buffer = new byte[4096];
    int len;
    while ((len = is.read(buffer)) > 0) {
      os.write(buffer, 0, len);
    }
    is.close();
    os.close();
  }

  @PluginMethod
  public void recognize(PluginCall call) {
    try {
      if (!modelLoaded) {
        loadModel();
      }

      byte[] audio = call.getArrayBuffer("audio");
      if (audio == null) {
        call.reject("No audio data provided");
        return;
      }

      Decoder decoder = new Decoder(model, 16000);
      decoder.acceptWaveInfo(audio, audio.length);
      String result = decoder.getResult();

      JSObject ret = new JSObject();
      ret.put("text", result);
      ret.put("confidence", decoder.getConfidence());
      call.resolve(ret);
    } catch (Exception e) {
      call.reject("Speech recognition failed", e);
    }
  }
}
