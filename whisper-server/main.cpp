// whisper-server.cpp - Standalone whisper.cpp IPC server
// Reads audio file path from stdin, outputs JSON transcription to stdout
// Build: cmake -B build -G "Visual Studio 17 2022" && cmake --build build --config Release

#include <iostream>
#include <string>
#include <fstream>
#include <sstream>
#include <vector>
#include <cstdint>

#include "whisper.h"

struct TranscriptionResult {
    std::string text;
    std::string pinyin;
    double confidence;
    std::string tones;
};

std::string jsonEscape(const std::string& s) {
    std::string result;
    result.reserve(s.size() + 10);
    for (char c : s) {
        switch (c) {
            case '"': result += "\\\""; break;
            case '\\': result += "\\\\"; break;
            case '\n': result += "\\n"; break;
            case '\r': result += "\\r"; break;
            case '\t': result += "\\t"; break;
            default: result += c; break;
        }
    }
    return result;
}

void outputJSON(const TranscriptionResult& result) {
    printf("{\"text\":\"%s\",\"pinyin\":\"%s\",\"confidence\":%.2f,\"tones\":\"%s\"}\n",
           jsonEscape(result.text).c_str(),
           jsonEscape(result.pinyin).c_str(),
           result.confidence,
           jsonEscape(result.tones).c_str());
    std::cout << std::flush;
}

int main(int argc, char* argv[]) {
    std::string modelPath;

    for (int i = 1; i < argc; i++) {
        std::string arg = argv[i];
        if (arg == "-m" && i + 1 < argc) {
            modelPath = argv[i + 1];
            i++;
        }
    }

    if (modelPath.empty()) {
        std::cerr << "Usage: whisper-server -m <model_path>" << std::endl;
        return 1;
    }

    struct whisper_context* ctx = whisper_init_from_file(modelPath.c_str());
    if (!ctx) {
        std::cerr << "Error: failed to load model from " << modelPath << std::endl;
        return 1;
    }

    std::cout << "{\"status\":\"model_loaded\",\"model\":\"" << modelPath << "\"}" << std::endl;
    std::cout << std::flush;

    whisper_full_params wparams = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
    wparams.language = "zh";
    wparams.print_timestamps = 0;
    wparams.max_len = 999;
    wparams.split_on_word = false;
    wparams.max_tokens = 999;

    std::string audioPath;
    while (std::getline(std::cin, audioPath)) {
        audioPath.erase(0, audioPath.find_first_not_of(" \t\r\n"));
        audioPath.erase(audioPath.find_last_not_of(" \t\r\n") + 1);

        if (audioPath.empty() || audioPath == "quit" || audioPath == "exit") {
            break;
        }

        std::ifstream file(audioPath, std::ios::binary);
        if (!file.is_open()) {
            printf("{\"error\":\"Failed to open audio file: %s\"}\n", jsonEscape(audioPath).c_str());
            std::cout << std::flush;
            continue;
        }

        file.seekg(0, std::ios::end);
        size_t fileSize = file.tellg();
        file.seekg(0, std::ios::beg);

        std::vector<char> audioData(fileSize);
        file.read(audioData.data(), fileSize);
        file.close();

        std::vector<float> samples;
        samples.reserve(fileSize / 2);

        if (fileSize > 44) {
            int16_t* pcm = reinterpret_cast<int16_t*>(audioData.data() + 44);
            size_t numSamples = (fileSize - 44) / 2;
            for (size_t i = 0; i < numSamples; i++) {
                samples.push_back(pcm[i] / 32768.0f);
            }
        }

        if (samples.empty()) {
            printf("{\"error\":\"No audio samples\"}\n");
            std::cout << std::flush;
            continue;
        }

        int result = whisper_full(ctx, wparams, samples.data(), (int)samples.size());

        if (result != 0) {
            printf("{\"error\":\"Whisper error: %d\"}\n", result);
            std::cout << std::flush;
            continue;
        }

        int numSegments = whisper_full_n_segments(ctx);
        std::string fullText;

        for (int i = 0; i < numSegments; i++) {
            const char* text = whisper_full_get_segment_text(ctx, i);
            if (text) {
                fullText += text;
            }
        }

        double confidence = 0.5; // Default confidence when not available

        TranscriptionResult transResult;
        transResult.text = fullText;
        transResult.pinyin = "";
        transResult.confidence = confidence;
        transResult.tones = "";

        outputJSON(transResult);
    }

    whisper_free(ctx);
    return 0;
}
